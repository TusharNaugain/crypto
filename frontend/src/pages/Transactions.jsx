import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';

export default function Transactions() {
  const { transactions, addTransaction, deleteTransaction, showToast } = useAppContext();
  
  const [formData, setFormData] = useState({
    type: 'SELL', coin: 'BTC', exchange: 'WazirX',
    sellValue: '', costBasis: '', tdsDeducted: '',
    date: new Date().toISOString().split('T')[0], notes: ''
  });
  const [adding, setAdding] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.sellValue && !formData.costBasis) {
      showToast('Please enter sell value or cost basis', 'error');
      return;
    }
    setAdding(true);
    
    await addTransaction({
      ...formData,
      sellValue: parseFloat(formData.sellValue) || 0,
      costBasis: parseFloat(formData.costBasis) || 0,
      tdsDeducted: parseFloat(formData.tdsDeducted) || 0,
    });
    
    showToast(`${formData.type} transaction added ✅`, 'success');
    setFormData({ ...formData, sellValue: '', costBasis: '', tdsDeducted: '', notes: '' });
    setAdding(false);
  };

  const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });

  const missingTds = transactions.filter(t => t.sellValue > 10000 && t.tdsDeducted === 0).length;

  return (
    <div className="page active">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 className="page-title">Transactions</h1>
            <p className="page-sub">Your crypto transaction history for FY 2024–25</p>
          </div>
        </div>
      </div>
      
      <div className="card" style={{ marginBottom: '16px' }}>
        <div className="card-title">Add Transaction</div>
        <form onSubmit={handleSubmit}>
          <div className="form-row cols-3">
            <div className="form-group">
              <label>Type</label>
              <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                <option value="SELL">SELL</option>
                <option value="BUY">BUY</option>
                <option value="P2P">P2P</option>
                <option value="TRANSFER">TRANSFER</option>
                <option value="AIRDROP">AIRDROP</option>
              </select>
            </div>
            <div className="form-group">
              <label>Coin</label>
              <select value={formData.coin} onChange={e => setFormData({ ...formData, coin: e.target.value })}>
                <option>BTC</option><option>ETH</option><option>USDT</option>
                <option>BNB</option><option>MATIC</option><option>SOL</option>
              </select>
            </div>
            <div className="form-group">
              <label>Exchange</label>
              <select value={formData.exchange} onChange={e => setFormData({ ...formData, exchange: e.target.value })}>
                <option>WazirX</option><option>CoinDCX</option><option>Binance</option>
                <option>P2P</option><option>Other</option>
              </select>
            </div>
          </div>
          <div className="form-row cols-3">
            <div className="form-group">
              <label>Sell Value (₹)</label>
              <input type="number" placeholder="e.g. 50000" value={formData.sellValue} onChange={e => setFormData({ ...formData, sellValue: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Cost Basis (₹)</label>
              <input type="number" placeholder="e.g. 35000" value={formData.costBasis} onChange={e => setFormData({ ...formData, costBasis: e.target.value })} />
            </div>
            <div className="form-group">
              <label>TDS Deducted (₹)</label>
              <input type="number" placeholder="e.g. 500" value={formData.tdsDeducted} onChange={e => setFormData({ ...formData, tdsDeducted: e.target.value })} />
            </div>
          </div>
          <div className="form-row cols-2">
            <div className="form-group">
              <label>Date</label>
              <input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Notes (optional)</label>
              <input type="text" placeholder="e.g. Long-term hold" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={adding}>
            {adding ? 'Adding...' : '+ Add Transaction'}
          </button>
        </form>
      </div>
      
      <div className="card">
        <div className="card-title" style={{ justifyContent: 'space-between', display: 'flex' }}>
          Transaction History
          <span className="metric-badge badge-blue">{transactions.length} records</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Type</th><th>Coin</th><th>Exchange</th>
                <th>Sell (₹)</th><th>Cost (₹)</th><th>Profit (₹)</th><th>TDS (₹)</th>
                <th>Tax Flags</th><th></th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(t => {
                const profit = t.sellValue > 0 ? t.sellValue - t.costBasis : 0;
                const flags = [];
                if (t.type === 'P2P') flags.push(<span key="p2p" style={{ fontSize: '10px', background: 'rgba(245,158,11,0.15)', color: '#f59e0b', padding: '1px 6px', borderRadius: '10px', marginRight:'4px' }}>P2P</span>);
                if (t.sellValue > 1000000) flags.push(<span key="high" style={{ fontSize: '10px', background: 'rgba(239,68,68,0.15)', color: '#ef4444', padding: '1px 6px', borderRadius: '10px', marginRight:'4px' }}>HIGH VALUE</span>);
                if (t.sellValue > 10000 && t.tdsDeducted === 0) flags.push(<span key="notds" style={{ fontSize: '10px', background: 'rgba(245,158,11,0.15)', color: '#f59e0b', padding: '1px 6px', borderRadius: '10px' }}>NO TDS</span>);
                
                return (
                  <tr key={t._id}>
                    <td>{fmtDate(t.date)}</td>
                    <td><span className={`pill pill-${t.type.toLowerCase()}`}>{t.type}</span></td>
                    <td style={{ fontWeight: 500, color: 'var(--text)' }}>{t.coin}</td>
                    <td style={{ color: 'var(--text3)' }}>{t.exchange}</td>
                    <td>{t.sellValue > 0 ? fmt(t.sellValue) : '—'}</td>
                    <td>{fmt(t.costBasis)}</td>
                    <td style={{ color: profit > 0 ? 'var(--green)' : profit < 0 ? 'var(--red)' : 'var(--text3)' }}>
                      {t.sellValue > 0 ? (profit >= 0 ? '+' : '') + fmt(profit) : '—'}
                    </td>
                    <td>{t.tdsDeducted > 0 ? fmt(t.tdsDeducted) : '—'}</td>
                    <td>{flags}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => deleteTransaction(t._id)} style={{ padding: '4px 8px', fontSize: '11px', color: 'var(--red)' }}>✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
