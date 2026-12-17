// Writes public/data/markets.json: price and day change for the ticker line.
// Sources: CoinGecko (crypto), Yahoo Finance chart data, CNBC quotes as backup. A failure never stops the news.
import { writeFile, readFile, mkdir } from 'node:fs/promises';

const OUT = new URL('../public/data/markets.json', import.meta.url);
const ASSETS = [
  { id: 'spx',  label: 'S&P 500', yahoo: '^GSPC',    cnbc: '.SPX',   decimals: 0 },
  { id: 'ndx',  label: 'Nasdaq',  yahoo: '^IXIC',    cnbc: '.IXIC',  decimals: 0 },
  { id: 'gold', label: 'Gold',    yahoo: 'GC=F',     cnbc: '@GC.1',  decimals: 0 },
  { id: 'dxy',  label: 'DXY',     yahoo: 'DX-Y.NYB', cnbc: '.DXY',   decimals: 2 },
  { id: 'btc',  label: 'BTC',     yahoo: 'BTC-USD',  gecko: 'bitcoin',  decimals: 0 },
  { id: 'eth',  label: 'ETH',     yahoo: 'ETH-USD',  gecko: 'ethereum', decimals: 0 }
];
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36' };

async function yahoo(sym, host = 'query1') {
  if (!sym) throw new Error('n/a');
  const url = `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=15m`;
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Yahoo HTTP ${res.status}`);
  const m = (await res.json()).chart?.result?.[0]?.meta;
  const price = m?.regularMarketPrice, prev = m?.chartPreviousClose ?? m?.previousClose;
  if (!(price > 0) || !(prev > 0)) throw new Error('Yahoo: no price');
  return { price, change: (price / prev - 1) * 100 };
}
const yahoo2 = (sym) => yahoo(sym, 'query2');
let cnbcCache = null;
async function cnbc(sym) {
  if (!sym) throw new Error('n/a');
  if (!cnbcCache) {
    const all = ASSETS.map((a) => a.cnbc).filter(Boolean).join('|');
    const url = `https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=${encodeURIComponent(all)}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json`;
    cnbcCache = fetch(url, { headers: UA, signal: AbortSignal.timeout(10000) }).then(async (res) => {
      if (!res.ok) throw new Error(`CNBC HTTP ${res.status}`);
      const q = (await res.json()).FormattedQuoteResult?.FormattedQuote || [];
      return Object.fromEntries(q.map((x) => [x.symbol, x]));
    });
  }
  const q = (await cnbcCache)[sym];
  const num = (v) => +String(v ?? '').replace(/[^0-9.\-]/g, '');
  const price = num(q?.last), change = num(q?.change_pct);
  if (!(price > 0)) throw new Error('CNBC: no price');
  return { price, change: Number.isFinite(change) ? change : 0 };
}
let geckoCache = null;
async function gecko(id) {
  if (!id) throw new Error('n/a');
  geckoCache ||= fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true', { headers: UA, signal: AbortSignal.timeout(10000) })
    .then((r) => { if (!r.ok) throw new Error(`CoinGecko HTTP ${r.status}`); return r.json(); });
  const q = (await geckoCache)[id];
  if (!(q?.usd > 0)) throw new Error('CoinGecko: no price');
  return { price: q.usd, change: q.usd_24h_change || 0 };
}

async function main() {
  let previous = {};
  try { for (const a of JSON.parse(await readFile(OUT, 'utf8')).assets) previous[a.id] = a; } catch {}
  const assets = await Promise.all(ASSETS.map(async (a) => {
    const sources = [['CoinGecko', gecko, a.gecko], ['CNBC', cnbc, a.cnbc], ['Yahoo', yahoo, a.yahoo], ['Yahoo 2', yahoo2, a.yahoo]];
    for (const [name, fn, sym] of sources.filter(([, , sym]) => sym)) {
      try { const q = await fn(sym); console.log(`  ✓ ${a.label}: ${q.price.toFixed(2)} (${q.change.toFixed(2)}%) via ${name}`); return { id: a.id, label: a.label, decimals: a.decimals, ...q }; }
      catch (e) { console.warn(`  ! ${a.label} via ${name}: ${e.message}`); }
    }
    return previous[a.id] ? { ...previous[a.id], stale: true } : null;   // keep the last known price
  }));
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), assets: assets.filter(Boolean) }));
}
main().catch((e) => console.error(e)).finally(() => process.exit(0));
