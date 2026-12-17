// Fetches every feed in feeds.mjs and writes public/data/news.json.
// Usage: node scripts/fetch-news.mjs [--fixtures dir]  (fixtures = local XML files for testing)
import Parser from 'rss-parser';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { SECTIONS, PER_SECTION, MAX_AGE_HOURS } from './feeds.mjs';

const OUT = new URL('../public/data/news.json', import.meta.url);
const fixturesIdx = process.argv.indexOf('--fixtures');
const FIXTURES = fixturesIdx > -1 ? process.argv[fixturesIdx + 1] : null;

const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'daily-news-reader/1.0 (personal RSS reader)' },
  customFields: {
    item: [
      ['media:content', 'mediaContent', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnail', { keepArray: true }],
      ['content:encoded', 'contentEncoded']
    ]
  }
});

const clean = (s = '') =>
  s.replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/g, '’').replace(/&lsquo;/g, '‘')
    .replace(/&ldquo;|&rdquo;/g, '"').replace(/&hellip;/g, '…')
    .replace(/\s+/g, ' ').trim();

function pickImage(item) {
  const fromMedia = (arr) => {
    if (!Array.isArray(arr) || !arr.length) return null;
    // choose the widest image offered
    const sorted = [...arr].sort((a, b) => (+(b?.$?.width) || 0) - (+(a?.$?.width) || 0));
    for (const m of sorted) {
      const url = m?.$?.url;
      const medium = m?.$?.medium;
      const type = m?.$?.type || '';
      if (url && (!medium || medium === 'image') && (!type || type.startsWith('image'))) return url;
    }
    return null;
  };
  const img =
    fromMedia(item.mediaContent) ||
    fromMedia(item.mediaThumbnail) ||
    (item.enclosure && (item.enclosure.type || 'image').startsWith('image') ? item.enclosure.url : null);
  if (img) return img;
  const html = item.contentEncoded || item.content || '';
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? m[1] : null;
}

async function loadFeed(feed) {
  if (FIXTURES) {
    const name = feed.url.replace(/[^a-z0-9]+/gi, '_') + '.xml';
    try { return await parser.parseString(await readFile(`${FIXTURES}/${name}`, 'utf8')); }
    catch { return { items: [] }; }
  }
  // native fetch with a hard time limit, so one slow site can't hang the whole run
  const res = await fetch(feed.url, {
    signal: AbortSignal.timeout(20000),
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; daily-news-reader/1.0)', Accept: 'application/rss+xml, application/xml, text/xml, */*' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parser.parseString(await res.text());
}

// ---- importance ranking ---------------------------------------------------
// A story matters more when (1) several different outlets are covering it,
// (2) the outlets put it near the top of their feed, and (3) it is recent.
const STOP = new Set(('the and for with that this from have has are was were will into after over about than what when where who why how they their them more most just also says said news live '
  + 'della delle degli dello dalla dalle nella nelle sono come anche alla alle allo agli dopo prima dove quando oggi ecco perché questo questa quella sulla sulle tutto tutti ancora contro').split(' '));
const words = (t) => new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w)));
function similar(a, b) {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared >= 2 && shared / Math.min(a.size, b.size) >= 0.4;
}
function rankByImportance(items) {
  const bags = items.map((it) => words(it.title));
  const now = Date.now();
  items.forEach((it, i) => {
    const outlets = new Set();
    items.forEach((other, j) => { if (i !== j && other.source !== it.source && similar(bags[i], bags[j])) outlets.add(other.source); });
    const ageH = (now - Date.parse(it.time)) / 3600e3;
    const fresh = ageH < 6 ? 1 : ageH < 12 ? 0.6 : ageH < 24 ? 0.3 : 0;
    const placement = Math.max(0, 1 - it.pos / 8);   // top 8 of a feed count
    it.score = 3 * outlets.size + 2 * placement + 1.5 * fresh + (it.image ? 0.3 : 0);
  });
  items.sort((a, b) => b.score - a.score || b.time.localeCompare(a.time));
  // the same event twice in a row looks repetitive: push near-duplicates of a higher story down
  let moves = 0;
  for (let i = 1; i < Math.min(items.length, 6) && moves < items.length; i++) {
    const bag = words(items[i].title);
    if (items.slice(0, i).some((prev) => similar(words(prev.title), bag))) { items.push(items.splice(i--, 1)[0]); moves++; }
  }
}

async function fetchSection(section) {
  const cutoff = Date.now() - MAX_AGE_HOURS * 3600e3;
  const results = await Promise.allSettled(section.feeds.map(loadFeed));
  const items = [];
  results.forEach((r, i) => {
    const feed = section.feeds[i];
    if (r.status !== 'fulfilled') {
      console.warn(`  ! ${section.name} / ${feed.source}: ${r.reason?.message || r.reason}`);
      return;
    }
    (r.value.items || []).forEach((it, pos) => {
      const title = clean(it.title);
      const link = it.link || it.guid;
      if (!title || !link || !/^https?:/.test(link)) return;
      const time = Date.parse(it.isoDate || it.pubDate || '') || Date.now();
      if (time < cutoff) return;
      items.push({
        title,
        summary: clean(it.contentSnippet || it.summary || it.content || '').slice(0, 280),
        link,
        source: feed.source,
        time: new Date(time).toISOString(),
        image: pickImage(it),
        lang: section.lang,
        pos  // position in the source's own feed: editors list their main stories first
      });
    });
    console.log(`  ✓ ${section.name} / ${feed.source}: ${r.value.items?.length || 0} items`);
  });

  // drop duplicate titles
  const seen = new Set();
  const unique = items.filter((it) => {
    const key = it.title.toLowerCase().replace(/[^a-z0-9à-ù]+/g, '').slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  rankByImportance(unique);
  return { id: section.id, name: section.name, lang: section.lang, items: unique.slice(0, PER_SECTION).map(({ pos, score, ...rest }) => rest) };
}

// ---- better pictures --------------------------------------------------------
// Feed thumbnails are often tiny or missing. The article page's own share image
// (og:image) is the large, editor-chosen photo, so use it for the stories on screen.
async function pageImage(url) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; daily-news-reader/1.0)', Accept: 'text/html' }
    });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 400000);
    const tag = (name) => {
      const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']+)["']`, 'i');
      const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${name}["']`, 'i');
      return (html.match(re1) || html.match(re2) || [])[1];
    };
    let img = tag('og:image:secure_url') || tag('og:image') || tag('twitter:image') || tag('twitter:image:src');
    if (!img) return null;
    img = img.replace(/&amp;/g, '&');
    img = new URL(img, url).href;
    return /^https:\/\//.test(img) && !/logo|placeholder|default[-_]?(og|share)|blank\.gif/i.test(img) ? img : null;
  } catch { return null; }
}
function upgradeThumb(u) {
  // ask image services for a larger size when the feed links a small one
  return u
    ? u.replace(/(ichef\.bbci\.co\.uk\/(?:ace\/standard|news)\/)\d+\//, '$1976/')
       .replace(/([?&](?:w|width))=\d+/i, '$1=1000')
    : u;
}
async function improveImages(list) {
  const queue = [...list];
  const worker = async () => {
    while (queue.length) {
      const it = queue.shift();
      const better = await pageImage(it.link);
      it.image = better || upgradeThumb(it.image);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
}

async function main() {
  console.log('Fetching news…');
  const sections = await Promise.all(SECTIONS.map(fetchSection));

  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, 'utf8')); } catch {}

  // keep the last good stories for a section whose feeds all failed this time
  for (const s of sections) {
    if (!s.items.length && previous) {
      const old = previous.sections?.find((p) => p.id === s.id);
      if (old?.items?.length) { s.items = old.items; console.warn(`  ! ${s.name}: kept previous stories`); }
    }
  }

  // top story: the most important Italy story of the day (see rankByImportance)
  const italy = sections.find((s) => s.id === 'italy')?.items || [];
  const top = italy[0] || sections.find((s) => s.items.length)?.items[0] || null;

  // the stories visible on the dashboard: top story + first 6 of each section
  const onScreen = new Set([top, ...sections.flatMap((s) => s.items.slice(0, 6))].filter(Boolean));
  if (!FIXTURES) await improveImages([...onScreen]);
  const withPics = [...onScreen].filter((it) => it.image).length;
  console.log(`Pictures: ${withPics} of ${onScreen.size} stories on screen`);

  const data = { updated: new Date().toISOString(), top, sections };
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(data, null, 1));
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  console.log(`Wrote ${total} stories to public/data/news.json`);
  if (!total) process.exitCode = 1;
}

main().then(() => process.exit()).catch((e) => { console.error(e); process.exit(1); });
