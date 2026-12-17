// Writes public/data/markets.json: price and day change for the ticker line.
// Main source: Yahoo Finance chart data. Backup: Stooq. A failure never stops the news.
import { writeFile, readFile, mkdir } from 'node:fs/promises';

const OUT = new URL('../public/data/markets.json', import.meta.url);
const ASSETS = [
  { id: 'spx',  label: 'S&P 500', yahoo: '^GSPC',    stooq: '^spx',   decimals: 0 },
  { id: 'ndx',  label: 'Nasdaq',  yahoo: '^IXIC',    stooq: '^ndq',   decimals: 0 },
  { id: 'gold', label: 'Gold',    yahoo: 'GC=F',     stooq: 'xauusd', decimals: 0 },
  { id: 'dxy',  label: 'DXY',     yahoo: 'DX-Y.NYB', stooq: 'dx.f',   decimals: 2 },
  { id: 'btc',  label: 'BTC',     yahoo: 'BTC-USD',  stooq: 'btcusd', decimals: 0 },
  { id: 'eth',  label: 'ETH',     yahoo: 'ETH-USD',  stooq: 'ethusd', decimals: 0 }
];
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36' };

async function yahoo(sym) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=15m`;
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Yahoo HTTP ${res.status}`);
  const m = (await res.json()).chart?.result?.[0]?.meta;
  const price = m?.regularMarketPrice, prev = m?.chartPreviousClose ?? m?.previousClose;
  if (!(price > 0) || !(prev > 0)) throw new Error('Yahoo: no price');
  return { price, change: (price / prev - 1) * 100 };
}
async function stooq(sym) {
  // daily bars: last row = today, previous row = yesterday's close
  const res = await fetch(`https://stooq.com/q/d/l/?s=${encodeURIComponent(sym)}&i=d`, { headers: UA, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Stooq HTTP ${res.status}`);
  const rows = (await res.text()).trim().split('\n').slice(-2).map((r) => r.split(','));
  const price = +rows[1]?.[4], prev = +rows[0]?.[4];
  if (!(price > 0) || !(prev > 0)) throw new Error('Stooq: no price');
  return { price, change: (price / prev - 1) * 100 };
}

async function main() {
  let previous = {};
  try { for (const a of JSON.parse(await readFile(OUT, 'utf8')).assets) previous[a.id] = a; } catch {}
  const assets = await Promise.all(ASSETS.map(async (a) => {
    for (const [name, fn, sym] of [['Yahoo', yahoo, a.yahoo], ['Stooq', stooq, a.stooq]]) {
      try { const q = await fn(sym); console.log(`  ✓ ${a.label}: ${q.price.toFixed(2)} (${q.change.toFixed(2)}%) via ${name}`); return { id: a.id, label: a.label, decimals: a.decimals, ...q }; }
      catch (e) { console.warn(`  ! ${a.label} via ${name}: ${e.message}`); }
    }
    return previous[a.id] ? { ...previous[a.id], stale: true } : null;   // keep the last known price
  }));
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), assets: assets.filter(Boolean) }));
}
main().catch((e) => console.error(e)).finally(() => process.exit(0));
