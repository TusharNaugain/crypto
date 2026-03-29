import React, { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';

export default function RiskEngine() {
  const { transactions } = useAppContext();

  const riskData = useMemo(() => {
    const p2p = transactions.filter(t => t.type === 'P2P');
    const sells = transactions.filter(t => t.type === 'SELL' || t.type === 'P2P');
    const totalSells = sells.reduce((s,t) => s + (t.sellValue||0), 0);
    const p2pCount = p2p.length;
    const totalTDS = sells.reduce((s,t) => s + (t.tdsDeducted||0), 0);
    const expectedTDS = sells.filter(t => (t.sellValue||0) > 10000).reduce((s,t) => s + (t.sellValue||0) * 0.01, 0);

    let score = 0;
    const factors = [];
    const recs = [];

    // P2P Factor
    const p2pScore = Math.min(40, Math.round(p2pCount * 1.5));
    score += p2pScore;
    factors.push({ label: `P2P transactions (${p2pCount})`, score: p2pScore, max: 40, level: p2pCount > 20 ? 'red' : p2pCount > 10 ? 'amber' : 'green' });
    if (p2pCount >= 3) recs.push({ icon:'🔴', title:'Reduce P2P Transactions', detail:`${p2pCount} P2P transactions from unknown accounts elevates freeze risk. Use exchange withdrawals.` });

    // ITR Factor
    const itrScore = totalSells > 2000000 ? 20 : totalSells > 500000 ? 12 : 3;
    score += itrScore;
    factors.push({ label: 'ITR filing status', score: itrScore, max: 20, level: totalSells > 2000000 ? 'red' : 'amber' });
    recs.push({ icon:'🔴', title:'File ITR-2 Immediately', detail:`₹${(totalSells/100000).toFixed(1)}L in crypto sells with no ITR filed triggers automatic IT scrutiny. Deadline: July 31.` });

    // TDS shortfall
    const tdsShortfall = Math.max(0, expectedTDS - totalTDS);
    const tdsScore = Math.min(15, Math.round(tdsShortfall / 2000));
    score += tdsScore;
    factors.push({ label: `TDS shortfall (₹${Math.round(tdsShortfall).toLocaleString('en-IN')})`, score: tdsScore, max: 15, level: tdsShortfall > 20000 ? 'red' : tdsShortfall > 5000 ? 'amber' : 'green' });

    // Large transactions
    const largeTxns = sells.filter(t => (t.sellValue||0) > 1000000).length;
    const largeScore = largeTxns * 5;
    score += largeScore;
    factors.push({ label: `Large transactions >₹10L (${largeTxns})`, score: Math.min(15, largeScore), max: 15, level: largeTxns > 0 ? 'amber' : 'green' });
    if (largeTxns > 0) recs.push({ icon:'🟡', title:'Prepare Source of Funds Docs', detail:'Transactions >₹10L are auto-reported under PMLA. Keep ITR, bank statements, and exchange records ready.' });

    // Extra recommendations
    recs.push({ icon:'🟡', title:'Respond to AIS Portal', detail:'If AIS mismatch found, file feedback on incometax.gov.in > AIS > Submit Feedback within 15 days.' });
    
    const finalScore = Math.min(100, score);
    return {
      score: finalScore,
      level: finalScore >= 70 ? 'HIGH' : finalScore >= 40 ? 'MEDIUM' : 'LOW',
      color: finalScore >= 70 ? '#ef4444' : finalScore >= 40 ? '#f59e0b' : '#22c55e',
      factors, recs,
      freezeProb: Math.min(99, Math.round(finalScore * 0.65)),
    };
  }, [transactions]);

  return (
    <div className="page active">
      <div className="page-header">
        <h1 className="page-title">Risk Engine</h1>
        <p className="page-sub">AI-powered freeze probability and compliance risk scoring</p>
      </div>
      
      <div className="grid-2">
        <div className="card" style={{ textAlign: 'center' }}>
          <div className="card-title" style={{ justifyContent: 'center' }}>Overall Risk Score</div>
          <div className="gauge-wrap">
            <svg viewBox="0 0 200 120" width="200">
              <defs>
                <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#22c55e"/>
                  <stop offset="50%" stopColor="#f59e0b"/>
                  <stop offset="100%" stopColor="#ef4444"/>
                </linearGradient>
              </defs>
              <path d="M20 100 A 80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" strokeLinecap="round"/>
              <path d="M20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#gaugeGrad)" strokeWidth="14" strokeLinecap="round"/>
              <line 
                x1="100" y1="100" x2="100" y2="30" 
                stroke="white" strokeWidth="2.5" strokeLinecap="round" 
                transform={`rotate(${(riskData.score / 100) * 180 - 90} 100 100)`} 
              />
              <circle cx="100" cy="100" r="5" fill="white"/>
            </svg>
            <div className="gauge-score" style={{ color: riskData.color }}>{riskData.score}</div>
            <div className="gauge-label" style={{ color: riskData.color }}>
              {riskData.level.charAt(0) + riskData.level.slice(1).toLowerCase()} Risk
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text3)', marginTop: '4px' }}>
              Freeze probability: <span style={{ color: riskData.color, fontWeight: 600 }}>{riskData.freezeProb}%</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Factor Breakdown</div>
          <div>
            {riskData.factors.map(f => (
              <div className="prog-row" key={f.label}>
                <div className="prog-header">
                  <span className="prog-label">{f.label}</span>
                  <span className="prog-val" style={{ color: `var(--${f.level})` }}>
                    {f.level.toUpperCase()}
                  </span>
                </div>
                <div className="prog-bar">
                  <div className={`prog-fill prog-${f.level}`} style={{ width: `${Math.round((f.score/f.max)*100)}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Recommended Actions</div>
        <div>
          {riskData.recs.map((r, i) => (
            <div className={`notif ${r.icon.includes('🔴')?'notif-high':r.icon.includes('🟡')?'notif-medium':'notif-low'}`} key={i}>
              <div className="notif-dot"></div>
              <div><strong>{r.title}</strong> — {r.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
