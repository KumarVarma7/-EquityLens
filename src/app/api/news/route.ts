import { NextRequest, NextResponse } from 'next/server'
import { NIFTY50_INSTRUMENTS } from '@/data/nifty50'
import { getOrLoad } from '@/services/marketData/cache'

type NewsItem = {
  headline: string
  articleUrl: string
  source: string
  publicationAt: string | null
  matchedSymbols: string[]
  categories: string[]
  sentiment: 'Positive' | 'Negative' | 'Neutral' | 'Mixed' | 'Insufficient information'
  sentimentConfidence: number
  summary: string
}

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function classifySentiment(headline: string): { sentiment: NewsItem['sentiment']; confidence: number } {
  const text = headline.toLowerCase()
  const positive = /(order win|contract|profit growth|revenue growth|record revenue|launch|expansion|acquisition completed|dividend)/i
  const negative = /(loss|decline|fall|disruption|regulatory action|fine|penalty|downgrade|cancelled|investigation)/i
  const uncertainty = /(may|mulls|seeks|expects|guidance|plans|proposal|lowest bidder|tender)/i
  const positiveHit = positive.test(text)
  const negativeHit = negative.test(text)
  if (positiveHit && negativeHit) return { sentiment: 'Mixed', confidence: 0.55 }
  if (negativeHit) return { sentiment: 'Negative', confidence: uncertainty.test(text) ? 0.55 : 0.65 }
  if (positiveHit) return { sentiment: 'Positive', confidence: uncertainty.test(text) ? 0.55 : 0.65 }
  if (uncertainty.test(text)) return { sentiment: 'Insufficient information', confidence: 0.45 }
  return { sentiment: 'Neutral', confidence: 0.55 }
}

function classifyCategories(headline: string): string[] {
  const categories: string[] = []
  const rules: Array<[RegExp, string]> = [
    [/order|contract|award|tender|bidder/i, 'Order win'],
    [/project|manufactur|facility|expansion|capital expenditure/i, 'Project / expansion'],
    [/quarter|annual|earnings|revenue|profit/i, 'Financial results'],
    [/dividend|buyback|bonus|stock split/i, 'Corporate action'],
    [/acquisition|merger|joint venture|partnership/i, 'Corporate transaction'],
    [/management|director|chief executive|appointment/i, 'Management change'],
    [/regulatory|sebi|government|legal|fine|penalty/i, 'Regulatory / legal'],
  ]
  rules.forEach(([pattern, category]) => {
    if (pattern.test(headline) && !categories.includes(category)) categories.push(category)
  })
  return categories.length ? categories : ['General company news']
}

async function fetchFeed(url: string): Promise<NewsItem[]> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'EquityLens/3.0 (permitted news feed)' }, cache: 'no-store', signal: controller.signal })
    if (!response.ok) return []
    const xml = await response.text()
    const items = Array.from(xml.matchAll(/<(?:item|entry)[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi))
    return items.slice(0, 30).flatMap((match) => {
      const block = match[1]
      const headlineMatch = block.match(/<(?:title)[^>]*>([\s\S]*?)<\/(?:title)>/i)
      const linkMatch = block.match(/<(?:link)[^>]*>([\s\S]*?)<\/(?:link)>/i) ?? block.match(/<link[^>]+href=["']([^"']+)["']/i)
      const dateMatch = block.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i)
      const descriptionMatch = block.match(/<(?:description|summary)[^>]*>([\s\S]*?)<\/(?:description|summary)>/i)
      if (!headlineMatch) return []
      const headline = decodeXml(headlineMatch[1])
      const articleUrl = decodeXml(linkMatch?.[1] ?? '')
      if (!headline || !/^https?:\/\//i.test(articleUrl)) return []
      const text = `${headline} ${descriptionMatch ? decodeXml(descriptionMatch[1]) : ''}`
      const matchedSymbols = NIFTY50_INSTRUMENTS
        .filter((instrument) => new RegExp(`\\b${instrument.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split(/\s+(?:Ltd|Limited)\b/i)[0]}\\b`, 'i').test(text) || new RegExp(`\\b${instrument.symbol}\\b`, 'i').test(text))
        .map((instrument) => instrument.symbol)
      const sentiment = classifySentiment(headline)
      return [{
        headline,
        articleUrl,
        source: new URL(url).hostname,
        publicationAt: dateMatch ? (() => {
          const timestamp = Date.parse(decodeXml(dateMatch[1]))
          return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null
        })() : null,
        matchedSymbols,
        categories: classifyCategories(headline),
        sentiment: sentiment.sentiment,
        sentimentConfidence: sentiment.confidence,
        summary: descriptionMatch ? decodeXml(descriptionMatch[1]).slice(0, 280) : '',
      }]
    })
  } catch {
    return []
  } finally {
    clearTimeout(timeout)
  }
}

export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get('symbol')?.toUpperCase()
  const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? 1))
  const pageSize = Math.min(30, Math.max(1, Number(request.nextUrl.searchParams.get('pageSize') ?? 10)))
  const configuredFeeds = (process.env.MARKET_NEWS_RSS_URLS ?? '')
    .split(',')
    .map((feed) => feed.trim())
    .filter((feed) => /^https?:\/\//i.test(feed))
  const key = `news:rss:${configuredFeeds.join('|')}`
  const all = await getOrLoad(key, 300, 60, async () => {
    const batches = await Promise.all(configuredFeeds.map(fetchFeed))
    const unique = new Map<string, NewsItem>()
    batches.flat().forEach((item) => {
      const dedupKey = `${item.articleUrl}|${item.headline}`
      if (!unique.has(dedupKey)) unique.set(dedupKey, item)
    })
    return Array.from(unique.values()).sort((a, b) => {
      if (!a.publicationAt) return 1
      if (!b.publicationAt) return -1
      return Date.parse(b.publicationAt) - Date.parse(a.publicationAt)
    })
  })
  const filtered = symbol
    ? all.filter((item) => item.matchedSymbols.includes(symbol))
    : all
  const start = (page - 1) * pageSize
  return NextResponse.json({
    articles: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
    configuredFeedCount: configuredFeeds.length,
    limitation: configuredFeeds.length ? null : 'No permitted RSS feed URLs are configured.',
  }, { headers: { 'Cache-Control': 'private, max-age=60, stale-while-revalidate=300' } })
}
