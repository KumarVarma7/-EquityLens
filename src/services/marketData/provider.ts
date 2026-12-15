import { MarketDataService } from './marketDataService'
import { MockMarketDataProvider } from './mockProvider'

export const marketDataProvider = new MockMarketDataProvider()
export const realMarketDataProvider = new MarketDataService()
