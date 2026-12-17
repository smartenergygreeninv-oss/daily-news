// News sources per section.
// Milano and Italy use Italian-language sources: their articles stay in Italian.
// Every other section uses English-language sources, so the app reads in English.
export const SECTIONS = [
  {
    id: 'milano', name: 'Milano', lang: 'it',
    feeds: [
      { source: 'Il Giorno', url: 'https://www.ilgiorno.it/rss/milano' },
      { source: 'MilanoToday', url: 'https://www.milanotoday.it/rss' },
      { source: 'ANSA Lombardia', url: 'https://www.ansa.it/lombardia/notizie/lombardia_rss.xml' }
    ]
  },
  {
    id: 'italy', name: 'Italy', lang: 'it',
    feeds: [
      { source: 'ANSA', url: 'https://www.ansa.it/sito/ansait_rss.xml' },
      { source: 'la Repubblica', url: 'https://www.repubblica.it/rss/homepage/rss2.0.xml' },
      { source: 'Il Post', url: 'https://www.ilpost.it/feed/' }
    ]
  },
  {
    id: 'europe', name: 'Europe', lang: 'en',
    feeds: [
      { source: 'Politico Europe', url: 'https://www.politico.eu/feed/' },
      { source: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml' },
      { source: 'The Guardian', url: 'https://www.theguardian.com/world/europe-news/rss' }
    ]
  },
  {
    id: 'world', name: 'World', lang: 'en',
    feeds: [
      { source: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
      { source: 'The Guardian', url: 'https://www.theguardian.com/world/rss' },
      { source: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' }
    ]
  },
  {
    id: 'economy', name: 'Economy', lang: 'en',
    feeds: [
      { source: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
      { source: 'The Guardian', url: 'https://www.theguardian.com/business/rss' }
    ]
  },
  {
    id: 'ai', name: 'AI', lang: 'en',
    feeds: [
      { source: 'The Verge', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
      { source: 'MIT Technology Review', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed' },
      { source: 'The Guardian', url: 'https://www.theguardian.com/technology/artificialintelligenceai/rss' }
    ]
  },
  {
    id: 'health', name: 'Health', lang: 'en',
    feeds: [
      { source: 'BBC Health', url: 'https://feeds.bbci.co.uk/news/health/rss.xml' },
      { source: 'The Guardian', url: 'https://www.theguardian.com/society/health/rss' }
    ]
  },
  {
    id: 'sport', name: 'Sport', lang: 'en',
    feeds: [
      { source: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml' },
      { source: 'Football Italia', url: 'https://football-italia.net/feed/' },
      { source: 'The Guardian', url: 'https://www.theguardian.com/football/rss' }
    ]
  }
];

export const PER_SECTION = 12;      // stories kept per section
export const MAX_AGE_HOURS = 48;    // older stories are dropped
