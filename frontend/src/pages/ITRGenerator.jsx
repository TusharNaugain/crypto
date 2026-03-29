import React, { useState, useMemo } from 'react';
import axios from 'axios';
import { useAppContext } from '../context/AppContext';

export default function ITRGenerator() {
  const { transactions } = useAppContext();
  const [loading, setLoading] = useState(false);
  const [instructions, setInstructions] = useState('');

  const taxMode = useMemo(() => {
    const sells = transactions.filter(t => t.type === 'SELL' || t.type === 'P2P');
    const totalSell = sells.reduce((s,t) => s + (t.sellValue||0), 0);
    const totalCost = sells.reduce((s,t) => s + (t.costBasis||0), 0);
    const totalTDS = sells.reduce((s,t) => s + (t.tdsDeducted||0), 0);

    const profit = sells.reduce((s,t) => s + Math.max(0, (t.sellValue||0) - (t.costBasis||0)), 0);
    const base = profit * 0.30;
    const cess = base * 0.04;
    const total = base + cess;
    const net = Math.max(0, total - totalTDS);

    return { totalSell, totalCost, profit, base, cess, total, totalTDS, net };
  }, [transactions]);

  const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

  const getInst = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/api/itr/generate-instructions', taxMode);
      if (res.data && res.data.success) {
        setInstructions(res.data.data.instructions);
      }
    } catch (err) {
      setInstructions(`1. Log in to incometax.gov.in
2. Go to File -> Income Tax Return -> ITR-2
3. Select 'Schedule VDA' (Virtual Digital Assets).
4. Enter Total Sell Value (consideration): ${fmt(taxMode.totalSell)}
5. Enter Cost of Acquisition: ${fmt(taxMode.totalCost)}
6. The portal will automatically calculate the profit (${fmt(taxMode.profit)}) and apply the 30% tax rate plus 4% cess.
7. Verify TDS credit of ${fmt(taxMode.totalTDS)} in 'Schedule TDS'.`);
    } finally {
      setLoading(false);
    }
  };

  const schedule = [
    { label: '1st', date: '2024-06-15', pct: 15 },
    { label: '2nd', date: '2024-09-15', pct: 45 },
    { label: '3rd', date: '2024-12-15', pct: 75 },
    { label: 'Final', date: '2025-03-15', pct: 100 },
  ];

  return (
    <div className="page active">
      <div className="page-header">
        <h1 className="page-title">ITR Generator</h1>
        <p className="page-sub">Auto-generate Schedule VDA details for ITR-2 filing and Advance Tax Schedule</p>
      </div>

      <div className="card">
        <div className="card-title">Schedule VDA Preview</div>
        <div className="tax-box">
          <div className="itr-data-row"><span>Full value of consideration (total sells)</span><span>{fmt(taxMode.totalSell)}</span></div>
          <div className="itr-data-row"><span>Cost of acquisition</span><span>{fmt(taxMode.totalCost)}</span></div>
          <div className="itr-data-row"><span>Income from VDA (profit)</span><span style={{ color: 'var(--green)' }}>{fmt(taxMode.profit)}</span></div>
          <div className="itr-data-row"><span>Tax u/s 115BBH @ 30%</span><span>{fmt(taxMode.base)}</span></div>
          <div className="itr-data-row"><span>Health & Education Cess @ 4%</span><span>{fmt(taxMode.cess)}</span></div>
          <div className="itr-data-row"><span>TDS credit u/s 194S</span><span style={{ color: 'var(--green)' }}>−{fmt(taxMode.totalTDS)}</span></div>
          <div className="itr-data-row" style={{ background: 'var(--surface3)' }}>
            <span style={{ fontWeight: 600 }}>NET TAX PAYABLE</span>
            <span style={{ color: 'var(--red)', fontSize: '16px', fontWeight: 700 }}>{fmt(taxMode.net)}</span>
          </div>
        </div>

        <button className="btn btn-primary" style={{ marginTop: '16px', width: '100%' }} disabled={loading} onClick={getInst}>
          {loading ? 'Generating...' : 'Generate AI Filing Instructions'}
        </button>

        {instructions && (
          <div className="card" style={{ marginTop: '16px', marginBottom: 0 }}>
            <div className="card-title">ITR-2 Filing Instructions <span className="metric-badge badge-blue" style={{ marginLeft: '4px' }}>AI</span></div>
            <div style={{ fontSize: '13px', color: 'var(--text2)', lineHeight: 1.8, whiteSpace: 'pre-line' }}>{instructions}</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">Advance Tax Schedule</div>
        <p style={{ fontSize: '12px', color: 'var(--text3)', marginBottom: '14px' }}>
          Avoid Sections 234B/234C penalties. If tax liability exceeds ₹10,000, you must pay quarterly advance tax.
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Installment</th><th>Due Date</th><th>Cumulative %</th><th>Amount Due (₹)</th><th>Status</th><th>Est. Penalty (₹)</th>
              </tr>
            </thead>
            <tbody>
              {schedule.map(s => {
                const amt = Math.round(taxMode.net * s.pct / 100);
                const past = new Date(s.date) < new Date();
                const interest = past ? Math.round(amt * 0.01 * 3) : 0;
                
                return (
                  <tr key={s.label}>
                    <td>{s.label} installment</td>
                    <td>{s.date}</td>
                    <td>{s.pct}%</td>
                    <td>{fmt(amt)}</td>
                    <td>
                      <span className={`pill ${past ? 'pill-p2p' : 'pill-buy'}`}>{past ? 'Missed' : 'Upcoming'}</span>
                    </td>
                    <td style={{ color: interest > 0 ? 'var(--red)' : 'var(--text3)' }}>{interest > 0 ? fmt(interest) : '—'}</td>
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
