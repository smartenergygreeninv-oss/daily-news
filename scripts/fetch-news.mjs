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
    for (const it of r.value.items || []) {
      const title = clean(it.title);
      const link = it.link || it.guid;
      if (!title || !link || !/^https?:/.test(link)) continue;
      const time = Date.parse(it.isoDate || it.pubDate || '') || Date.now();
      if (time < cutoff) continue;
      items.push({
        title,
        summary: clean(it.contentSnippet || it.summary || it.content || '').slice(0, 280),
        link,
        source: feed.source,
        time: new Date(time).toISOString(),
        image: pickImage(it),
        lang: section.lang
      });
    }
    console.log(`  ✓ ${section.name} / ${feed.source}: ${r.value.items?.length || 0} items`);
  });

  // newest first, drop duplicate titles, mix sources so one feed doesn't dominate
  items.sort((a, b) => b.time.localeCompare(a.time));
  const seen = new Set();
  const unique = items.filter((it) => {
    const key = it.title.toLowerCase().replace(/[^a-z0-9à-ù]+/g, '').slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // prefer a story with a picture as the section's lead
  const leadIdx = unique.slice(0, 4).findIndex((it) => it.image);
  if (leadIdx > 0) unique.unshift(unique.splice(leadIdx, 1)[0]);
  return { id: section.id, name: section.name, lang: section.lang, items: unique.slice(0, PER_SECTION) };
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

  // top story: the newest Milano story with a picture, else the newest Milano or Italy story
  const local = [...(sections.find((s) => s.id === 'milano')?.items || []), ...(sections.find((s) => s.id === 'italy')?.items || [])];
  const top = local.find((it) => it.image) || local[0] || sections.find((s) => s.items.length)?.items[0] || null;

  const data = { updated: new Date().toISOString(), top, sections };
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(data, null, 1));
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  console.log(`Wrote ${total} stories to public/data/news.json`);
  if (!total) process.exitCode = 1;
}

main().then(() => process.exit()).catch((e) => { console.error(e); process.exit(1); });
