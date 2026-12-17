// Reads your calendar (secret iCal address) and writes public/data/cal.json, ENCRYPTED.
// The app is public, so the calendar is only readable on a phone that knows the passphrase.
// Needs two GitHub secrets: CAL_ICS_URL (the calendar's secret iCal address) and CAL_KEY (a passphrase).
import ical from 'node-ical';
import { webcrypto as crypto } from 'node:crypto';
import { writeFile, mkdir } from 'node:fs/promises';

const URLS = (process.env.CAL_ICS_URL || '').split(/\s+/).filter(Boolean);  // several calendars: separate with spaces
const KEY = process.env.CAL_KEY || '';
const OUT = new URL('../public/data/cal.json', import.meta.url);
const TZ = 'Europe/Rome';

if (!URLS.length || !KEY) { console.log('Calendar not set up (no CAL_ICS_URL / CAL_KEY secret): skipped.'); process.exit(0); }

// midnight in Rome, as a Date
function romeMidnight(offsetDays = 0) {
  const now = new Date();
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now.getTime() + offsetDays * 864e5));
  const guess = new Date(`${ymd}T00:00:00Z`);
  const romeAtGuess = new Date(guess.toLocaleString('en-US', { timeZone: TZ }));
  const utcAtGuess = new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(guess.getTime() - (romeAtGuess - utcAtGuess));
}

async function main() {
  const from = romeMidnight(0), to = new Date(romeMidnight(2).getTime() - 1);  // today and tomorrow
  const events = [];
  for (const url of URLS) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = ical.sync.parseICS(await res.text());
      for (const ev of Object.values(data)) {
        if (ev.type !== 'VEVENT' || ev.status === 'CANCELLED') continue;
        for (const inst of ical.expandRecurringEvent(ev, { from, to, expandOngoing: true })) {
          events.push({
            title: String(inst.summary?.val ?? inst.summary ?? 'Busy').slice(0, 120),
            start: new Date(inst.start).toISOString(),
            end: inst.end ? new Date(inst.end).toISOString() : null,
            allDay: !!inst.isFullDay,
            where: String(ev.location?.val ?? ev.location ?? '').slice(0, 80)
          });
        }
      }
      console.log(`Calendar ${URLS.indexOf(url) + 1}: ok`);
    } catch (e) { console.warn(`Calendar ${URLS.indexOf(url) + 1}: ${e.message}`); }
  }
  events.sort((a, b) => (b.allDay - a.allDay) || a.start.localeCompare(b.start));

  // AES-256-GCM, key from the passphrase with PBKDF2 (same as the app does in the browser)
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey('raw', enc.encode(KEY), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const payload = JSON.stringify({ updated: new Date().toISOString(), events });
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(payload)));
  const b64 = (u) => Buffer.from(u).toString('base64');
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), data: b64(data) }));
  console.log(`Calendar: ${events.length} events today/tomorrow, encrypted`);
}
main().catch((e) => { console.error(e); process.exit(0); });  // a calendar problem must never stop the news
