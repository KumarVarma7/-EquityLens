'use client'
import { useState } from 'react'

export function PositionTools({ currentPrice }: { currentPrice: number }) {
  const [quantity, setQuantity] = useState(13)
  const [average, setAverage] = useState(351.84)
  const [price, setPrice] = useState(currentPrice)

  const [oldQuantity, setOldQuantity] = useState(67)
  const [oldAverage, setOldAverage] = useState(25.87)
  const [newQuantity, setNewQuantity] = useState(20)
  const [newPrice, setNewPrice] = useState(31)

  const [lossQuantity, setLossQuantity] = useState(67)
  const [lossAverage, setLossAverage] = useState(25.87)
  const [acceptableLoss, setAcceptableLoss] = useState(500)
  const [futurePrice, setFuturePrice] = useState(currentPrice)

  const invested = quantity * average
  const value = quantity * price
  const pnl = value - invested
  const pnlPercent = invested ? (pnl / invested) * 100 : 0
  const oldInvestment = oldQuantity * oldAverage
  const additionalInvestment = newQuantity * newPrice
  const totalQuantity = oldQuantity + newQuantity
  const newAverage = totalQuantity ? (oldInvestment + additionalInvestment) / totalQuantity : 0

  const lossTotalInvestment = lossQuantity * lossAverage
  const requiredPrice = lossQuantity ? (lossTotalInvestment - acceptableLoss) / lossQuantity : 0
  const futureValue = lossQuantity * futurePrice
  const futurePnl = futureValue - lossTotalInvestment
  const futureReturn = lossTotalInvestment ? (futurePnl / lossTotalInvestment) * 100 : 0

  const number = (value: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)

  return (
    <div className="position-tools">
      <section className="card tool-panel">
        <div className="panel-heading"><div><span className="eyebrow">POSITION ANALYSIS</span><h2>Profit / loss</h2></div></div>
        <div className="input-grid">
          <label>Quantity owned<input type="number" min="0" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></label>
          <label>Average purchase price<input type="number" min="0" step="0.01" value={average} onChange={(e) => setAverage(Number(e.target.value))} /></label>
          <label>Current market price<input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label>
        </div>
        <div className="result-grid">
          <div><span>Investment</span><strong>₹{number(invested)}</strong></div>
          <div><span>Current value</span><strong>₹{number(value)}</strong></div>
          <div><span>Unrealized P/L</span><strong className={pnl >= 0 ? 'up' : 'down'}>{pnl >= 0 ? '+' : '−'}₹{number(Math.abs(pnl))}</strong></div>
          <div><span>Return</span><strong className={pnl >= 0 ? 'up' : 'down'}>{pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%</strong></div>
        </div>
      </section>

      <section className="card tool-panel">
        <div className="panel-heading"><div><span className="eyebrow">AVERAGING CALCULATOR</span><h2>Recalculate your average</h2></div></div>
        <div className="input-grid">
          <label>Current quantity<input type="number" min="0" value={oldQuantity} onChange={(e) => setOldQuantity(Number(e.target.value))} /></label>
          <label>Current average<input type="number" min="0" step="0.01" value={oldAverage} onChange={(e) => setOldAverage(Number(e.target.value))} /></label>
          <label>Additional quantity<input type="number" min="0" value={newQuantity} onChange={(e) => setNewQuantity(Number(e.target.value))} /></label>
          <label>Purchase price<input type="number" min="0" step="0.01" value={newPrice} onChange={(e) => setNewPrice(Number(e.target.value))} /></label>
        </div>
        <div className="result-grid">
          <div><span>Existing investment</span><strong>₹{number(oldInvestment)}</strong></div>
          <div><span>Additional investment</span><strong>₹{number(additionalInvestment)}</strong></div>
          <div><span>Total investment</span><strong>₹{number(oldInvestment + additionalInvestment)}</strong></div>
          <div><span>New average</span><strong>₹{number(newAverage)}</strong></div>
        </div>
      </section>

      <section className="card tool-panel">
        <div className="panel-heading"><div><span className="eyebrow">LOSS-RECOVERY PLANNER</span><h2>Required selling price</h2></div></div>
        <div className="input-grid">
          <label>Quantity<input type="number" min="0" value={lossQuantity} onChange={(e) => setLossQuantity(Number(e.target.value))} /></label>
          <label>Average purchase price<input type="number" min="0" step="0.01" value={lossAverage} onChange={(e) => setLossAverage(Number(e.target.value))} /></label>
          <label>Maximum acceptable loss<input type="number" min="0" step="1" value={acceptableLoss} onChange={(e) => setAcceptableLoss(Number(e.target.value))} /></label>
          <label>Possible future price<input type="number" min="0" step="0.01" value={futurePrice} onChange={(e) => setFuturePrice(Number(e.target.value))} /></label>
        </div>
        <div className="recovery-result">
          <span>Required price for loss limit</span>
          <strong>₹{number(Math.max(requiredPrice, 0))}</strong>
        </div>
        <div className="mini-scenario">
          <div><span>Portfolio value</span><strong>₹{number(futureValue)}</strong></div>
          <div><span>Profit / loss</span><strong className={futurePnl >= 0 ? 'up' : 'down'}>{futurePnl >= 0 ? '+' : '−'}₹{number(Math.abs(futurePnl))}</strong></div>
          <div><span>Return</span><strong className={futurePnl >= 0 ? 'up' : 'down'}>{futureReturn >= 0 ? '+' : ''}{futureReturn.toFixed(2)}%</strong></div>
        </div>
      </section>
    </div>
  )
}
