'use strict';

const LOOK = {
  milano:  { color: '#B91C1C', deep: '#7F1D1D', tint: '#FDECEC', icon: 'M3 21h18M5 21V9l4-3v15M9 21V4l6 3v14M15 21V11l4 2v8' },
  italy:   { color: '#15803D', deep: '#14532D', tint: '#E8F5EC', icon: 'M5 21V4M5 4h12l-2 4 2 4H5' },
  europe:  { color: '#1D4ED8', deep: '#1E3A8A', tint: '#E8EEFC', icon: 'M12 3l1.5 3L17 6.5 14.5 9l.6 3.5L12 11l-3.1 1.5.6-3.5L7 6.5 10.5 6z M5 17h14M7 21h10' },
  world:   { color: '#0F766E', deep: '#134E4A', tint: '#E3F4F2', icon: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18' },
  economy: { color: '#A16207', deep: '#713F12', tint: '#FBF3DF', icon: 'M4 20h16M6 16l4-5 3 3 5-7M14 7h4v4' },
  energy:  { color: '#0369A1', deep: '#0C4A6E', tint: '#E0F2FE', icon: 'M13 2L4 14h7l-1 8 9-12h-7z' },
  ai:      { color: '#7C3AED', deep: '#4C1D95', tint: '#F1EAFD', icon: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4M10 10h4v4h-4z' },
  health:  { color: '#BE185D', deep: '#831843', tint: '#FCE7F1', icon: 'M12 20s-8-4.5-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.5-8 10-8 10M8 12h2l1-2 2 4 1-2h2' },
  sport:   { color: '#C2410C', deep: '#7C2D12', tint: '#FDEFE6', icon: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7l4 3-1.5 5h-5L8 10z' }
};
const BOOKMARK = 'M6 3h12v18l-6-4-6 4z';

const state = { data: null, tab: 'all', view: 'today', saved: loadSaved() };
const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
function vars(id) { const l = LOOK[id] || LOOK.world; return `--c:${l.color};--deep:${l.deep};--tint:${l.tint}`; }
function icon(id, cls = '') { return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${(LOOK[id] || LOOK.world).icon}"/></svg>`; }

function ago(iso) {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

function loadSaved() { try { return JSON.parse(localStorage.getItem('saved') || '[]'); } catch { return []; } }
function isSaved(link) { return state.saved.some((s) => s.link === link); }
function toggleSave(item) {
  state.saved = isSaved(item.link) ? state.saved.filter((s) => s.link !== item.link) : [item, ...state.saved].slice(0, 200);
  localStorage.setItem('saved', JSON.stringify(state.saved));
  render();
}

// every rendered story gets an index into this list, so buttons can find it
let rendered = [];
function track(item, sectionId) { rendered.push({ ...item, section: sectionId }); return rendered.length - 1; }

function itBadge(item) { return item.lang === 'it' ? '<span class="it" title="Original in Italian">IT</span>' : ''; }
function saveBtn(item, idx) {
  const on = isSaved(item.link);
  return `<button class="save${on ? ' on' : ''}" data-save="${idx}" aria-label="${on ? 'Remove from saved' : 'Save story'}" aria-pressed="${on}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${BOOKMARK}"/></svg></button>`;
}
function artBlock(item, sectionId, extra = '') {
  const img = safeUrl(item.image);
  return `<div class="art">${extra}<div class="blob"></div>${icon(sectionId, 'glyph')}${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>`;
}
function lang(item) { return item.lang === 'it' ? ' lang="it"' : ''; }

function heroHtml(item) {
  const sid = item.section || 'italy';
  return `<a class="hero" style="${vars(sid)}" href="${esc(safeUrl(item.link))}" target="_blank" rel="noopener">
    ${artBlock(item, sid, `<span class="badge">TOP STORY · ${esc((sectionName(sid) || '').toUpperCase())}</span>`)}
    <div class="body">
      <div class="src">${esc(item.source)} ${itBadge(item)}</div>
      <h2${lang(item)}>${esc(item.title)}</h2>
      <div class="meta">${ago(item.time)}</div>
    </div></a>`;
}
function leadHtml(item, sid) {
  const idx = track(item, sid);
  const img = safeUrl(item.image);
  return `<article class="lead" style="${vars(sid)}">
    <a class="txt" href="${esc(safeUrl(item.link))}" target="_blank" rel="noopener">
      <div class="src">${esc(item.source)} ${itBadge(item)}</div>
      <h4${lang(item)}>${esc(item.title)}</h4>
      <div class="meta">${ago(item.time)}</div>
    </a>
    <div class="pic">${icon(sid)}${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
    ${saveBtn(item, idx)}
  </article>`;
}
function rowHtml(item, sid) {
  const idx = track(item, sid);
  const img = safeUrl(item.image);
  return `<article class="row" style="${vars(sid)}">
    <a class="txt" href="${esc(safeUrl(item.link))}" target="_blank" rel="noopener">
      <div class="src">${esc(item.source)} ${itBadge(item)}</div>
      <h4${lang(item)}>${esc(item.title)}</h4>
      <div class="meta">${ago(item.time)}</div>
    </a>
    <div class="thumb">${icon(sid)}${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
    ${saveBtn(item, idx)}
  </article>`;
}
function sectionName(id) { return state.data?.sections.find((s) => s.id === id)?.name || ''; }

function sectionHtml(s, full) {
  if (!s.items.length) return '';
  const items = full ? s.items : s.items.slice(0, 5);
  return `<section style="${vars(s.id)}">
    <div class="shead"><div class="name"><div class="chip">${icon(s.id)}</div><h3>${esc(s.name)}</h3></div>
      ${full ? '' : `<button class="seeall" data-tab="${s.id}">See all ›</button>`}</div>
    ${leadHtml(items[0], s.id)}
    ${items.length > 1 ? `<div class="list">${items.slice(1).map((it) => rowHtml(it, s.id)).join('')}</div>` : ''}
  </section>`;
}

function render() {
  rendered = [];
  const d = state.data;
  const now = new Date();
  $('date').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.view === state.view));
  const titles = { today: 'Today', sections: 'Sections', saved: 'Saved', alerts: 'Alerts' };
  $('title').textContent = state.view === 'today' ? greeting() : titles[state.view];
  $('cheer').textContent = state.view === 'today' ? 'You are amazing!!' : '';
  renderIdea();
  renderAgenda();
  renderTicker();
  renderMatch();

  const showPills = state.view === 'today' && d;
  $('pills').style.display = showPills ? '' : 'none';
  if (showPills) {
    const list = [{ id: 'all', name: 'For you' }, ...d.sections.filter((s) => s.items.length)];
    $('pills').innerHTML = list.map((s) => {
      const on = s.id === state.tab;
      const bg = on ? (s.id === 'all' ? '#FFFFFF' : LOOK[s.id]?.color) : '';
      const fg = on ? (s.id === 'all' ? '#0B0B0F' : '#FFFFFF') : '';
      return `<button class="pill" data-tab="${s.id}" aria-pressed="${on}" style="${on ? `background:${bg};color:${fg}` : ''}">${esc(s.name)}</button>`;
    }).join('');
  }

  let hero = '', feed = '';
  if (!d) {
    feed = `<div class="empty"><b>Loading the news…</b>If this takes long, check your connection.</div>`;
  } else if (state.view === 'today') {
    if (state.tab === 'all') {
      if (d.top) hero = heroHtml({ ...d.top, section: d.sections.find((s) => s.items.some((i) => i.link === d.top.link))?.id || 'italy' });
      // skip the top story inside its own section
      feed = d.sections.map((s) => sectionHtml({ ...s, items: s.items.filter((i) => i.link !== d.top?.link) }, false)).join('');
    } else {
      const s = d.sections.find((x) => x.id === state.tab);
      feed = s ? sectionHtml(s, true) : '';
    }
  } else if (state.view === 'sections') {
    feed = `<div class="grid">${d.sections.map((s) => `<button class="tile" style="${vars(s.id)}" data-tab="${s.id}">${icon(s.id)}${esc(s.name)}</button>`).join('')}</div>`;
  } else if (state.view === 'saved') {
    feed = state.saved.length
      ? `<section><div class="list">${state.saved.map((it) => rowHtml(it, it.section || 'world')).join('')}</div></section>`
      : `<div class="empty"><b>Nothing saved yet</b>Tap the bookmark on any story to keep it here.</div>`;
  } else if (state.view === 'alerts') {
    feed = `<div class="empty"><b>Notifications are coming</b>Soon you'll be able to get the top stories sent straight to your phone.</div>`;
  }
  $('hero').innerHTML = hero;
  $('feed').innerHTML = feed;
  $('updated').innerHTML = d ? `News updated ${ago(d.updated)} · refreshes every 30 min<br><a href="https://github.com/smartenergygreeninv-oss/daily-news/actions/workflows/news.yml" target="_blank" rel="noopener">Fetch fresh news now ›</a>` : '';
}

// ---- today's discovery ----------------------------------------------------------
// discovery.json holds the day's discovery from Nicola's Iday app
let discovery = null, ideaOpen = false;
async function loadDiscovery() {
  try {
    const res = await fetch(`discovery.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) discovery = await res.json();
  } catch {}
  renderIdea();
}
function renderIdea() {
  const btn = $('idea'), more = $('ideatext'), on = state.view === 'today' && !!discovery?.title;
  btn.hidden = !on;
  more.hidden = !on || !ideaOpen;
  if (!on) return;
  btn.setAttribute('aria-expanded', ideaOpen);
  btn.innerHTML = `<small>${discovery.date === romeDay(new Date()) ? 'Today’s discovery' : 'Latest discovery'}</small><b>${esc(discovery.title)}</b>`;
  more.innerHTML = `${esc(discovery.text)} <span>${esc(discovery.subject)} · ${esc(discovery.source)}</span>`;
}

// ---- greeting and calendar ---------------------------------------------------
function romeHour() { return +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: 'numeric', hourCycle: 'h23' }).format(new Date()); }
function greeting() {
  const h = romeHour();
  return h >= 5 && h < 12 ? 'Good morning, Nico!' : h >= 12 && h < 18 ? 'Good afternoon, Nico!' : 'Good evening, Nico!';
}
const cal = { box: null, events: null, error: '' };
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function decryptCal(box, pass) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(box.salt), iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(box.iv) }, key, b64(box.data));
  return JSON.parse(new TextDecoder().decode(plain));
}
async function loadCal() {
  try {
    const res = await fetch(`data/cal.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) { cal.box = null; return renderAgenda(); }
    cal.box = await res.json();
    const pass = localStorage.getItem('calKey');
    if (pass) {
      try { cal.events = (await decryptCal(cal.box, pass)).events; cal.error = ''; }
      catch { cal.events = null; cal.error = 'The passphrase didn’t work. Please type it again.'; localStorage.removeItem('calKey'); }
    }
  } catch { /* offline: keep what we had */ }
  renderAgenda();
}
const romeDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d);
const hhmm = (iso) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
function renderAgenda() {
  const el = $('agenda');
  if (state.view !== 'today' || !cal.box) { el.innerHTML = ''; return; }
  if (!cal.events) {
    el.innerHTML = `<div class="agenda"><form class="unlock" id="unlock">
      <label for="calpass">Calendar</label>
      <input id="calpass" type="password" autocomplete="current-password" placeholder="Passphrase">
      <button type="submit">Unlock</button></form>${cal.error ? `<div class="err">${esc(cal.error)}</div>` : ''}</div>`;
    return;
  }
  const now = Date.now(), today = romeDay(new Date()), tomorrow = romeDay(new Date(now + 864e5));
  const upcoming = (day) => cal.events.filter((e) => romeDay(new Date(e.start)) === day || (e.allDay && e.start.slice(0, 10) === day))
    .filter((e) => e.allDay || !e.end || Date.parse(e.end) > now);
  let list = upcoming(today), label = 'Today';
  if (!list.length) { list = upcoming(tomorrow); label = 'Tomorrow'; }
  const rows = list.slice(0, 3).map((e) => `<div class="ev"><span class="t">${e.allDay ? 'All day' : hhmm(e.start)}</span>
    <span class="n">${esc(e.title)}${e.where ? ` <span class="w">· ${esc(e.where)}</span>` : ''}</span></div>`).join('');
  const more = list.length > 3 ? `<div class="ev"><span class="t"></span><span class="n w">+${list.length - 3} more</span></div>` : '';
  el.innerHTML = `<div class="agenda"><div class="lbl">${label}</div>${rows || '<div class="ev"><span class="n w">Nothing on your calendar. Enjoy!</span></div>'}${more}</div>`;
}
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'unlock') return;
  e.preventDefault();
  const pass = $('calpass').value.trim();
  if (!pass) return;
  localStorage.setItem('calKey', pass);
  await loadCal();
});

// ---- market ticker -------------------------------------------------------------
let markets = null;
async function loadMarkets() {
  try {
    const res = await fetch(`data/markets.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) { markets = await res.json(); localStorage.setItem('lastMarkets', JSON.stringify(markets)); }
  } catch {}
  renderTicker();
}
function renderTicker() {
  const el = $('ticker');
  if (state.view !== 'today' || !markets?.assets?.length) { el.innerHTML = ''; el.style.display = 'none'; return; }
  el.style.display = '';
  const items = markets.assets.map((a) => {
    const up = a.change >= 0;
    const price = a.price.toLocaleString('en-US', { minimumFractionDigits: a.decimals, maximumFractionDigits: a.decimals });
    return `<span class="tk"><b>${esc(a.label)}</b> ${price} <span class="${up ? 'up' : 'down'}">${up ? '▲' : '▼'}${Math.abs(a.change).toFixed(2)}%</span></span>`;
  }).join('');
  // one line that glides sideways like a stock ticker; the copy makes the loop seamless
  el.innerHTML = `<div class="track">${items}<span aria-hidden="true" class="copy">${items}</span></div>`;
}

// ---- AC Milan match ------------------------------------------------------------
// Read straight from ESPN's public scoreboard by the phone: the 30-minute news run is too slow for a live score.
const MILAN = '103';   // AC Milan's team id at ESPN
const MATCH_LEAGUES = {
  'ita.1': 'Serie A', 'ita.coppa_italia': 'Coppa Italia', 'ita.super_cup': 'Supercoppa',
  'uefa.europa': 'Europa League', 'uefa.champions': 'Champions League', 'uefa.europa.conf': 'Conference League',
  'club.friendly': 'Friendly'
};
const MIN = 60000;
const match = { ev: null, league: '', at: 0, timer: 0, run: 0 };
const matchState = (ev) => ev?.status?.type?.state || 'pre';   // pre, in or post

function showMatch(ev, now = Date.now()) {   // match day only: before, during and for a few hours after
  if (!ev) return false;
  const start = Date.parse(ev.date);
  if (matchState(ev) === 'in') return true;
  if (romeDay(new Date(start)) === romeDay(new Date(now))) return true;
  return start < now && now - start < 5 * 60 * MIN;
}
async function leagueMatch(league) {
  // ESPN files matches under the New York date, which also covers an evening match that runs past midnight in Rome
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/-/g, '');
  const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard?dates=${day}&limit=200`,
    { cache: 'no-store', signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(res.status);
  const mine = ((await res.json()).events || [])
    .map((e) => ({ ...e, ...e.competitions?.[0], date: e.date, status: e.competitions?.[0]?.status || e.status }))
    .filter((e) => e.competitors?.some((c) => String(c.team?.id) === MILAN) && showMatch(e));
  return mine.find((e) => matchState(e) === 'in') || mine[0] || null;
}
async function loadMatch() {
  clearTimeout(match.timer);
  const run = ++match.run;
  // once today's match is known, only its own competition needs checking
  const known = showMatch(match.ev) ? match.league : '';
  const leagues = known ? [known] : Object.keys(MATCH_LEAGUES);
  const found = await Promise.allSettled(leagues.map(leagueMatch));
  if (run !== match.run) return;   // a newer check has started
  const hit = found.findIndex((r) => r.value);
  if (hit > -1) Object.assign(match, { ev: found[hit].value, league: leagues[hit], at: Date.now() });
  else if (found.every((r) => r.status === 'fulfilled') || !showMatch(match.ev)) match.ev = null;   // on a failed check, keep the last score
  renderMatch();
  // every 30 seconds around and during the match, otherwise now and then
  const st = matchState(match.ev), toStart = match.ev ? Date.parse(match.ev.date) - Date.now() : Infinity;
  const failed = found.some((r) => r.status === 'rejected');
  const wait = match.ev && (st === 'in' || (st === 'pre' && toStart < 10 * MIN)) ? MIN / 2
    : st === 'pre' && match.ev ? Math.min(30 * MIN, toStart - 9 * MIN) : failed ? 5 * MIN : 30 * MIN;
  if (document.visibilityState === 'visible') match.timer = setTimeout(loadMatch, wait);
}
function matchLabel(ev) {
  const t = ev.status?.type || {}, st = matchState(ev);
  if (/POSTPONED|CANCEL|ABANDONED|SUSPENDED|DELAYED/.test(t.name || '')) return { text: t.description || 'Postponed', off: st !== 'in' };
  if (st === 'pre') return { text: ev.timeValid === false ? 'Today' : `Kick-off ${hhmm(ev.date)}`, off: true };
  if (st === 'post') return { text: /PEN/.test(t.name || '') ? 'After penalties' : /AET|EXTRA/.test(t.name || '') ? 'After extra time' : 'Full time' };
  return { text: /HALFTIME/.test(t.name || '') ? 'Half-time' : /SHOOTOUT/.test(t.name || '') ? 'Penalties' : ev.status?.displayClock || 'Live', live: true };
}
function scorers(ev, teamId) {
  const by = new Map();
  for (const d of ev.details || []) {
    if (!d.scoringPlay || d.shootout || String(d.team?.id) !== teamId) continue;
    const who = d.athletesInvolved?.[0]?.shortName || d.athletesInvolved?.[0]?.displayName || 'Goal';
    const when = `${d.clock?.displayValue || ''}${d.penaltyKick ? ' (pen)' : ''}${d.ownGoal ? ' (og)' : ''}`;
    by.set(who, [...(by.get(who) || []), when]);
  }
  return [...by].map(([who, when]) => `${who} ${when.join(', ')}`).join(' · ');
}
function renderMatch() {
  const el = $('match'), ev = match.ev;
  if (state.view !== 'today' || !showMatch(ev)) { el.innerHTML = ''; return; }
  const home = ev.competitors.find((c) => c.homeAway === 'home') || ev.competitors[0];
  const away = ev.competitors.find((c) => c !== home) || {};
  const l = matchLabel(ev);
  const name = (c) => (String(c.team?.id) === MILAN ? 'AC Milan' : c.team?.shortDisplayName || c.team?.displayName || '');
  const logo = (c) => { const u = safeUrl(c.team?.logo); return u ? `<img src="${esc(u)}" alt="" onerror="this.remove()">` : ''; };
  const pens = (c) => (c.shootoutScore != null ? `<small>(${esc(c.shootoutScore)})</small>` : '');
  const goals = l.off ? ['', ''] : [home, away].map((c) => scorers(ev, String(c.team?.id)));
  const old = l.live && Date.now() - match.at > 3 * MIN;   // connection lost: never pass an old score off as live
  el.innerHTML = `<div class="match">
    <div class="mtop"><span>${esc(MATCH_LEAGUES[match.league] || '')}</span><span class="${l.live && !old ? 'live' : ''}">${old ? `Score at ${hhmm(match.at)}` : esc(l.text)}</span></div>
    <div class="mrow"><span class="mt home">${esc(name(home))}${logo(home)}</span>
      <b class="ms">${l.off ? 'v' : `${esc(home.score ?? 0)}${pens(home)} – ${esc(away.score ?? 0)}${pens(away)}`}</b>
      <span class="mt">${logo(away)}${esc(name(away))}</span></div>
    ${goals.some(Boolean) ? `<div class="mgoals"><span>${esc(goals[0])}</span><span>${esc(goals[1])}</span></div>` : ''}</div>`;
}

async function load(force) {
  $('refresh').classList.add('spin');
  try {
    const res = await fetch(`data/news.json${force ? `?t=${Date.now()}` : ''}`, { cache: force ? 'reload' : 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    state.data = await res.json();
    localStorage.setItem('lastNews', JSON.stringify(state.data));
  } catch {
    if (!state.data) { // while the app is open, pick up each new batch of news by itself
setInterval(() => { if (document.visibilityState === 'visible') { load(true); loadCal(); loadMarkets(); loadDiscovery(); } }, 5 * 60000);

try { state.data = JSON.parse(localStorage.getItem('lastNews')); } catch {}
try { markets = JSON.parse(localStorage.getItem('lastMarkets')); } catch {} }
  } finally {
    $('refresh').classList.remove('spin');
    render();
  }
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#idea')) { ideaOpen = !ideaOpen; renderIdea(); return; }
  const tab = e.target.closest('[data-tab]');
  if (tab) { state.tab = tab.dataset.tab; state.view = 'today'; render(); window.scrollTo({ top: 0 }); return; }
  const view = e.target.closest('[data-view]');
  if (view) { state.view = view.dataset.view; if (state.view === 'today') state.tab = 'all'; render(); window.scrollTo({ top: 0 }); return; }
  const save = e.target.closest('[data-save]');
  if (save) { e.preventDefault(); toggleSave(rendered[+save.dataset.save]); }
});
$('refresh').addEventListener('click', () => { load(true); loadCal(); loadMarkets(); loadMatch(); loadDiscovery(); });
document.addEventListener('visibilitychange', () => {   // check the score at once on return, rest while in the background
  if (document.visibilityState === 'visible') loadMatch(); else clearTimeout(match.timer);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.data && Date.now() - Date.parse(state.data.updated) > 5 * 60000) { load(true); loadCal(); loadMarkets(); loadDiscovery(); }
});

// while the app is open, pick up each new batch of news by itself
setInterval(() => { if (document.visibilityState === 'visible') { load(true); loadCal(); loadMarkets(); loadDiscovery(); } }, 5 * 60000);

try { state.data = JSON.parse(localStorage.getItem('lastNews')); } catch {}
try { markets = JSON.parse(localStorage.getItem('lastMarkets')); } catch {}
render();
load(false);
loadCal();
loadMarkets();
loadMatch();
loadDiscovery();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => reg.update());
  // when a new version of the app arrives, switch to it straight away
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
}
