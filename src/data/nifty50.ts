export type Nifty50Instrument = {
  symbol: string
  name: string
  providerTicker: string
  isin: string
  sector: string
  industry: string
  exchange: 'NSE'
  assetType: 'EQUITY'
  indexMembership: 'NIFTY 50'
  indexWeight: number | null
  website: string | null
  investorRelations: string | null
  effectiveDate: string | null
  lastVerified: string
}

export const NIFTY50_LAST_VERIFIED = '2026-12-15'

export const NIFTY50_INSTRUMENTS: Nifty50Instrument[] = [
  ['ADANIENT','Adani Enterprises Ltd.','INE423A01024','Metals & Mining','Metals & Mining'],
  ['ADANIPORTS','Adani Ports and Special Economic Zone Ltd.','INE742F01042','Services','Services'],
  ['APOLLOHOSP','Apollo Hospitals Enterprise Ltd.','INE437A01024','Healthcare','Healthcare'],
  ['ASIANPAINT','Asian Paints Ltd.','INE021A01026','Consumer Durables','Consumer Durables'],
  ['AXISBANK','Axis Bank Ltd.','INE238A01034','Financial Services','Financial Services'],
  ['BSE','BSE Ltd.','INE118H01025','Financial Services','Financial Services'],
  ['BAJAJ-AUTO','Bajaj Auto Ltd.','INE917I01010','Automobile','Automobile and Auto Components'],
  ['BAJFINANCE','Bajaj Finance Ltd.','INE296A01032','Financial Services','Financial Services'],
  ['BAJAJFINSV','Bajaj Finserv Ltd.','INE918I01026','Financial Services','Financial Services'],
  ['BEL','Bharat Electronics Ltd.','INE263A01024','Capital Goods','Capital Goods'],
  ['BHARTIARTL','Bharti Airtel Ltd.','INE397D01024','Telecommunication','Telecommunication'],
  ['CIPLA','Cipla Ltd.','INE059A01026','Healthcare','Healthcare'],
  ['COALINDIA','Coal India Ltd.','INE522F01014','Oil & Gas','Oil Gas & Consumable Fuels'],
  ['DRREDDY',"Dr. Reddy's Laboratories Ltd.",'INE089A01031','Healthcare','Healthcare'],
  ['EICHERMOT','Eicher Motors Ltd.','INE066A01021','Automobile','Automobile and Auto Components'],
  ['ETERNAL','Eternal Ltd.','INE758T01015','Consumer Services','Consumer Services'],
  ['GRASIM','Grasim Industries Ltd.','INE047A01021','Construction Materials','Construction Materials'],
  ['HCLTECH','HCL Technologies Ltd.','INE860A01027','Information Technology','Information Technology'],
  ['HDFCBANK','HDFC Bank Ltd.','INE040A01034','Financial Services','Financial Services'],
  ['HDFCLIFE','HDFC Life Insurance Company Ltd.','INE795G01014','Financial Services','Financial Services'],
  ['HINDALCO','Hindalco Industries Ltd.','INE038A01020','Metals & Mining','Metals & Mining'],
  ['HINDUNILVR','Hindustan Unilever Ltd.','INE030A01027','Consumer Goods','Fast Moving Consumer Goods'],
  ['ICICIBANK','ICICI Bank Ltd.','INE090A01021','Financial Services','Financial Services'],
  ['ITC','ITC Ltd.','INE154A01025','Consumer Goods','Fast Moving Consumer Goods'],
  ['INFY','Infosys Ltd.','INE009A01021','Information Technology','Information Technology'],
  ['INDIGO','InterGlobe Aviation Ltd.','INE646L01027','Services','Services'],
  ['JSWSTEEL','JSW Steel Ltd.','INE019A01038','Metals & Mining','Metals & Mining'],
  ['JIOFIN','Jio Financial Services Ltd.','INE758E01017','Financial Services','Financial Services'],
  ['KOTAKBANK','Kotak Mahindra Bank Ltd.','INE237A01034','Financial Services','Financial Services'],
  ['LT','Larsen & Toubro Ltd.','INE018A01030','Industrials','Construction'],
  ['M&M','Mahindra & Mahindra Ltd.','INE101A01026','Automobile','Automobile and Auto Components'],
  ['MARUTI','Maruti Suzuki India Ltd.','INE585B01010','Automobile','Automobile and Auto Components'],
  ['MAXHEALTH','Max Healthcare Institute Ltd.','INE027H01010','Healthcare','Healthcare'],
  ['NTPC','NTPC Ltd.','INE733E01010','Power','Power'],
  ['NESTLEIND','Nestle India Ltd.','INE239A01024','Consumer Goods','Fast Moving Consumer Goods'],
  ['ONGC','Oil & Natural Gas Corporation Ltd.','INE213A01029','Oil & Gas','Oil Gas & Consumable Fuels'],
  ['POWERGRID','Power Grid Corporation of India Ltd.','INE752E01010','Power','Power'],
  ['RELIANCE','Reliance Industries Ltd.','INE002A01018','Oil & Gas','Oil Gas & Consumable Fuels'],
  ['SBILIFE','SBI Life Insurance Company Ltd.','INE123W01016','Financial Services','Financial Services'],
  ['SHRIRAMFIN','Shriram Finance Ltd.','INE721A01047','Financial Services','Financial Services'],
  ['SBIN','State Bank of India','INE062A01020','Financial Services','Financial Services'],
  ['SUNPHARMA','Sun Pharmaceutical Industries Ltd.','INE044A01036','Healthcare','Healthcare'],
  ['TCS','Tata Consultancy Services Ltd.','INE467B01029','Information Technology','Information Technology'],
  ['TATACONSUM','Tata Consumer Products Ltd.','INE192A01025','Consumer Goods','Fast Moving Consumer Foods'],
  ['TMPV','Tata Motors Passenger Vehicles Ltd.','INE155A01022','Automobile','Automobile and Auto Components'],
  ['TATASTEEL','Tata Steel Ltd.','INE081A01020','Metals & Mining','Metals & Mining'],
  ['TECHM','Tech Mahindra Ltd.','INE669C01036','Information Technology','Information Technology'],
  ['TITAN','Titan Company Ltd.','INE280A01028','Consumer Durables','Consumer Durables'],
  ['TRENT','Trent Ltd.','INE849A01020','Consumer Services','Consumer Services'],
  ['ULTRACEMCO','UltraTech Cement Ltd.','INE481G01011','Construction Materials','Construction Materials'],
].map(([symbol, name, isin, sector, industry]) => ({
  symbol,
  name,
  providerTicker: `${symbol}.NS`,
  isin,
  sector,
  industry,
  exchange: 'NSE',
  assetType: 'EQUITY',
  indexMembership: 'NIFTY 50',
  indexWeight: null,
  website: null,
  investorRelations: null,
  effectiveDate: null,
  lastVerified: NIFTY50_LAST_VERIFIED,
}))
