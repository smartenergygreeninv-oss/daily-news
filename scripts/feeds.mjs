// News sources per section.
// Milano, Italy and Energy (Italian renewables and infrastructure) use Italian-language sources: their articles stay in Italian.
// Every other section uses English-language sources, so the app reads in English.
export const SECTIONS = [
  {
    id: 'italy', name: 'Italy', lang: 'it',
    feeds: [
      { source: 'ANSA', url: 'https://www.ansa.it/sito/ansait_rss.xml' },
      { source: 'la Repubblica', url: 'https://www.repubblica.it/rss/homepage/rss2.0.xml' },
      { source: 'Il Fatto Quotidiano', url: 'https://www.ilfattoquotidiano.it/feed/' }
    ]
  },
  {
    id: 'europe', name: 'Europe', lang: 'en',
    feeds: [
      { source: 'Politico Europe', url: 'https://www.politico.eu/feed/' },
      { source: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml' },
      { source: 'Euronews', url: 'https://www.euronews.com/rss?level=theme&name=news' }
    ]
  },
  {
    id: 'world', name: 'World', lang: 'en',
    feeds: [
      { source: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
      { source: 'NPR', url: 'https://feeds.npr.org/1004/rss.xml' },
      { source: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' }
    ]
  },
  {
    id: 'milano', name: 'Milano', lang: 'it',
    feeds: [
      { source: 'Il Giorno', url: 'https://www.ilgiorno.it/rss/milano' },
      { source: 'MilanoToday', url: 'https://www.milanotoday.it/rss' },
      { source: 'ANSA Lombardia', url: 'https://www.ansa.it/lombardia/notizie/lombardia_rss.xml' }
    ]
  },
  {
    id: 'economy', name: 'Economy', lang: 'en',
    feeds: [
      { source: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
      { source: 'CNBC', url: 'https://www.cnbc.com/id/10001147/device/rss/rss.html' }
    ]
  },
  {
    id: 'energy', name: 'Energy', lang: 'it',
    // renewable energy and infrastructure in Italy (Italian sources, kept in Italian)
    feeds: [
      { source: 'QualEnergia', url: 'https://www.qualenergia.it/feed/' },
      { source: 'Rinnovabili.it', url: 'https://www.rinnovabili.it/feed/' },
      { source: 'pv magazine Italia', url: 'https://www.pv-magazine.it/feed/' },
      { source: 'Energia Oltre', url: 'https://energiaoltre.it/feed/' },
      { source: 'Ferrovie.Info', url: 'https://www.ferrovie.info/index.php/it/?format=feed&type=rss' },
      { source: 'Ingenio', url: 'https://www.ingenio-web.it/feed' }
    ]
  },
  {
    id: 'ai', name: 'AI', lang: 'en',
    feeds: [
      { source: 'The Verge', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
      { source: 'MIT Technology Review', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed' },
      { source: 'Ars Technica', url: 'https://arstechnica.com/ai/feed/' }
    ]
  },
  {
    id: 'health', name: 'Health', lang: 'en',
    feeds: [
      { source: 'BBC Health', url: 'https://feeds.bbci.co.uk/news/health/rss.xml' },
      { source: 'NPR Health', url: 'https://feeds.npr.org/1128/rss.xml' }
    ]
  },
  {
    id: 'sport', name: 'Sport', lang: 'en',
    feeds: [
      { source: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml' },
      { source: 'Football Italia', url: 'https://football-italia.net/feed/' },
      { source: 'Sky Sports', url: 'https://www.skysports.com/rss/12040' }
    ]
  }
];

export const PER_SECTION = 12;      // stories kept per section
export const MAX_AGE_HOURS = 48;    // older stories are dropped
