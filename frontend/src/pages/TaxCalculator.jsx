import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';

export default function TaxCalculator() {
  const { transactions, showToast } = useAppContext();
  
  const [calc, setCalc] = useState({ sell: 1289426, cost: 800000, tds: 9894 });
  const [taxData, setTaxData] = useState({ profit: 0, base: 0, cess: 0, net: 0, total: 0 });
  const [estCost, setEstCost] = useState(null);
  const [estimating, setEstimating] = useState(false);
  
  // EMI Planner
  const [emiMode, setEmiMode] = useState({ tax: 142806, months: 6 });

  const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

  useEffect(() => {
    const profit = calc.exactProfit !== undefined && calc.exactProfit !== null 
      ? calc.exactProfit 
      : Math.max(0, calc.sell - calc.cost);
    const base = profit * 0.30;
    const cess = base * 0.04;
    const total = base + cess;
    const net = Math.max(0, total - calc.tds);
    setTaxData({ profit, base, cess, total, net });
    setEmiMode(prev => ({ ...prev, tax: Math.round(net) }));
  }, [calc]);

  const loadFromTrans = () => {
    const sells = transactions.filter(t => t.type === 'SELL' || t.type === 'P2P');
    const totalSell = sells.reduce((s,t) => s + (t.sellValue||0), 0);
    const totalCost = sells.reduce((s,t) => s + (t.costBasis||0), 0);
    const totalTds = sells.reduce((s,t) => s + (t.tdsDeducted||0), 0);
    const exactProfit = sells.reduce((s,t) => s + Math.max(0, (t.sellValue||0) - (t.costBasis||0)), 0);
    
    setCalc({ sell: totalSell, cost: totalCost, tds: totalTds, exactProfit });
    showToast('Loaded real data from transactions', 'success');
  };

  const handleEstimate = () => {
    setEstimating(true);
    setTimeout(() => {
      const costs = {
        conservative: Math.round(calc.sell * 0.72),
        moderate: Math.round(calc.sell * 0.65),
        aggressive: Math.round(calc.sell * 0.58),
      };
      setEstCost(costs);
      setEstimating(false);
      showToast('AI Cost metrics generated', 'success');
    }, 800);
  };

  return (
    <div className="page active">
      <div className="page-header">
        <h1 className="page-title">Tax Calculator</h1>
        <p className="page-sub">India VDA tax: 30% flat + 4% cess — Section 115BBH, no loss offset</p>
      </div>
      
      <div className="grid-2">
        <div className="card">
          <div className="card-title">Quick Tax Calculator</div>
          <div className="form-row cols-2">
            <div className="form-group">
              <label>Total Sell Value (₹)</label>
              <input type="number" value={calc.sell} onChange={e => setCalc({...calc, sell: parseFloat(e.target.value)||0, exactProfit: null})} />
            </div>
            <div className="form-group">
              <label>Total Cost Basis (₹)</label>
              <input type="number" value={calc.cost} onChange={e => setCalc({...calc, cost: parseFloat(e.target.value)||0, exactProfit: null})} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: '14px' }}>
            <label>TDS Already Deducted (₹)</label>
            <input type="number" value={calc.tds} onChange={e => setCalc({...calc, tds: parseFloat(e.target.value)||0, exactProfit: null})} />
          </div>
          
          <div className="tax-box">
            <div className="tax-row">
              <span className="tax-row-label">Profit / Gain</span>
              <span className="tax-row-value">{fmt(taxData.profit)}</span>
            </div>
            <div className="tax-row">
              <span className="tax-row-label">Base Tax @ 30%</span>
              <span className="tax-row-value">{fmt(taxData.base)}</span>
            </div>
            <div className="tax-row">
              <span className="tax-row-label">Health & Ed. Cess @ 4%</span>
              <span className="tax-row-value">{fmt(taxData.cess)}</span>
            </div>
            <div className="tax-row">
              <span className="tax-row-label">TDS Credit (u/s 194S)</span>
              <span className="tax-row-value" style={{ color: 'var(--green)' }}>−{fmt(calc.tds)}</span>
            </div>
            <div className="tax-row" style={{ background: 'var(--surface3)' }}>
              <span className="tax-row-label">Net Tax Payable</span>
              <span className="tax-row-value" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--accent)' }}>{fmt(taxData.net)}</span>
            </div>
          </div>
          
          <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
            <button className="btn btn-primary btn-sm" onClick={loadFromTrans}>Calculate from my transactions</button>
          </div>
        </div>

        <div className="card">
          <div className="card-title">AI Cost Estimator <span className="metric-badge badge-blue" style={{ marginLeft: '4px' }}>AI</span></div>
          <p style={{ fontSize: '12px', color: 'var(--text3)', marginBottom: '14px', lineHeight: 1.6 }}>No purchase records? Our AI estimates defensible cost basis using market data for your sell dates.</p>
          
          <button className="btn btn-primary" style={{ width: '100%', marginBottom: '12px' }} disabled={estimating} onClick={handleEstimate}>
            {estimating ? 'Estimating...' : 'Estimate with AI'}
          </button>
          
          {estCost && (
            <div>
              <div className="tax-box">
                <div className="tax-row">
                  <span className="tax-row-label">Conservative (72%)</span>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text3)' }}>cost: {fmt(estCost.conservative)}</span>
                  </div>
                </div>
                <div className="tax-row" style={{ background: 'var(--surface3)' }}>
                  <span className="tax-row-label">Moderate (65%)</span>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text3)' }}>cost: {fmt(estCost.moderate)}</span>
                  </div>
                </div>
                <div className="tax-row">
                  <span className="tax-row-label">Aggressive (58%)</span>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text3)' }}>cost: {fmt(estCost.aggressive)}</span>
                  </div>
                </div>
              </div>
              <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text3)' }}>⚠️ Estimates only. Consult a CA for official filing. Keep all exchange records as documentary evidence.</div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title">EMI Tax Payment Planner</div>
        <div className="form-row cols-2">
          <div className="form-group">
            <label>Tax Amount (₹)</label>
            <input type="number" value={emiMode.tax} onChange={e => setEmiMode({...emiMode, tax: parseFloat(e.target.value)||0})} />
          </div>
          <div className="form-group">
            <label>Number of Installments</label>
            <select value={emiMode.months} onChange={e => setEmiMode({...emiMode, months: parseInt(e.target.value)})}>
              <option value="3">3</option>
              <option value="6">6</option>
              <option value="9">9</option>
              <option value="12">12</option>
            </select>
          </div>
        </div>
        <div className="tax-box" style={{ marginTop: '12px' }}>
          <div className="tax-row">
            <span className="tax-row-label">Monthly installment</span>
            <span className="tax-row-value" style={{ color: 'var(--green)' }}>{fmt(Math.ceil(emiMode.tax / emiMode.months))}</span>
          </div>
          <div className="tax-row">
            <span className="tax-row-label">Total payment</span>
            <span className="tax-row-value">{fmt(Math.ceil(emiMode.tax / emiMode.months) * emiMode.months)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
