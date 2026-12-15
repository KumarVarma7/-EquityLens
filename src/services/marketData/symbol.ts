const aliases: Record<string, { symbol: string; name: string }> = {
  SBIN: { symbol: 'SBIN', name: 'State Bank of India' },
  HINDCOPPER: { symbol: 'HINDCOPPER', name: 'Hindustan Copper Limited' },
  JINDALSTEL: { symbol: 'JINDALSTEL', name: 'Jindal Steel Limited' },
  GOLDBEES: { symbol: 'GOLDBEES', name: 'Nippon India ETF Gold BeES' },
  NIFTYBEES: { symbol: 'NIFTYBEES', name: 'Nippon India ETF Nifty 50 BeES' },
  SILVERBEES: { symbol: 'SILVERBEES', name: 'Nippon India ETF Silver BeES' },
  BANKBEES: { symbol: 'BANKBEES', name: 'Nippon India ETF Bank BeES' },
  NALCO: { symbol: 'NALCO', name: 'National Aluminium Company' },
  TATASTEEL: { symbol: 'TATASTEEL', name: 'Tata Steel Limited' },
  SUZLON: { symbol: 'SUZLON', name: 'Suzlon Energy Limited' },
  HCC: { symbol: 'HCC', name: 'Hindustan Construction Company' },
  CUPID: { symbol: 'CUPID', name: 'Cupid Limited' },
  SANDUMA: { symbol: 'SANDUMA', name: 'Sandur Manganese & Iron Ores' },
  RELIANCE: { symbol: 'RELIANCE', name: 'Reliance Industries Limited' },
  TCS: { symbol: 'TCS', name: 'Tata Consultancy Services Limited' },
  INFY: { symbol: 'INFY', name: 'Infosys Limited' },
  HDFCBANK: { symbol: 'HDFCBANK', name: 'HDFC Bank Limited' },
  ICICIBANK: { symbol: 'ICICIBANK', name: 'ICICI Bank Limited' },
};

export function normalizeSymbol(input: string): string {
  const raw = input
    .trim()
    .toUpperCase()
    .replace(/\.(NS|NSE)$/i, '')
    .replace(/\s+/g, '');

  const synonyms: Record<string, string> = {
    SBI: 'SBIN',
    STATEBANKOFINDIA: 'SBIN',
    HINDUSTANCOPPER: 'HINDCOPPER',
    HINDUSTANCOPPERLIMITED: 'HINDCOPPER',
    JINDALSTEEL: 'JINDALSTEL',
    JINDALSTEELANDPOWER: 'JINDALSTEL',
    'JINDALSTEEL&POWER': 'JINDALSTEL',
    TATASTEELLIMITED: 'TATASTEEL',
  };

  return synonyms[raw] ?? raw;
}

export function toProviderSymbol(
  symbol: string,
  exchange: 'NSE' = 'NSE'
): string {
  const normalized = normalizeSymbol(symbol);
  return `${normalized}.${exchange === 'NSE' ? 'NS' : 'BO'}`;
}

export function toEodhdSymbol(
  symbol: string,
  exchange: 'NSE' = 'NSE'
): string {
  return `${normalizeSymbol(symbol)}.${exchange}`;
}

export function getSymbolName(symbol: string): string | null {
  return aliases[normalizeSymbol(symbol)]?.name ?? null;
}

export function searchKnownSymbols(query: string) {
  const normalized = normalizeSymbol(query);
  const words = query.trim().toUpperCase();
  const existing = Object.entries(aliases)
    .filter(
      ([symbol, item]) =>
        symbol.includes(normalized) ||
        item.name.toUpperCase().includes(words)
    )
    .map(([symbol, item]) => ({
      symbol,
      companyName: item.name,
      exchange: 'NSE' as const,
    }));
  const nifty = NIFTY50_INSTRUMENTS
    .filter((item) =>
      item.symbol.includes(normalized) ||
      item.name.toUpperCase().includes(words)
    )
    .map((item) => ({
      symbol: item.symbol,
      companyName: item.name,
      exchange: 'NSE' as const,
    }));
  return [...existing, ...nifty].filter((item, index, all) =>
    all.findIndex((candidate) => candidate.symbol === item.symbol) === index
  );
}
import { NIFTY50_INSTRUMENTS } from '@/data/nifty50'
