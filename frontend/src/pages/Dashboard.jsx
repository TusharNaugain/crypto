import React, { useMemo } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useAppContext } from '../context/AppContext';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

export default function Dashboard() {
  const { transactions } = useAppContext();

  const metrics = useMemo(() => {
    const sells = transactions.filter(t => t.type === 'SELL' || t.type === 'P2P');
    const totalSell = sells.reduce((s,t) => s + (t.sellValue||0), 0);
    const totalCost = sells.reduce((s,t) => s + (t.costBasis||0), 0);
    const totalTDS = sells.reduce((s,t) => s + (t.tdsDeducted||0), 0);
    
    const profit = sells.reduce((s,t) => s + Math.max(0, (t.sellValue||0) - (t.costBasis||0)), 0);
    const base = profit * 0.30;
    const net = Math.max(0, (base + base * 0.04) - totalTDS);
    
    // Evaluate risk
    const p2pCount = transactions.filter(t => t.type === 'P2P').length;
    let riskScore = 3 + (p2pCount * 1.5) + (totalSell > 2000000 ? 20 : totalSell > 500000 ? 12 : 3);
    riskScore = Math.min(100, riskScore);

    return { totalSell, profit, net, sellsCount: sells.length, riskScore, p2pCount, totalTDS };
  }, [transactions]);

  const fmtShort = (n) => {
    if (n >= 10000000) return '₹' + (n/10000000).toFixed(1) + 'Cr';
    if (n >= 100000) return '₹' + (n/100000).toFixed(2) + 'L';
    if (n >= 1000) return '₹' + (n/1000).toFixed(1) + 'K';
    return '₹' + Math.round(n).toLocaleString('en-IN');
  };

  const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

  // Chart data
  const monthlyData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [{
      label: 'Sell Volume (₹)',
      data: [320000, 370000, 137000, 372426, 0, 0], // Hardcoded for preview matching user design
      backgroundColor: 'rgba(79,140,255,0.4)',
      borderColor: 'rgba(79,140,255,0.8)',
      borderWidth: 1,
      borderRadius: 4,
    }]
  };

  const coinDist = useMemo(() => {
    const counts = {};
    transactions.filter(t => (t.sellValue||0) > 0).forEach(t => {
      counts[t.coin] = (counts[t.coin] || 0) + t.sellValue;
    });
    if (Object.keys(counts).length === 0) return { labels: ['No Data'], datasets: [{ data: [1], backgroundColor: ['#333'] }] };
    return {
      labels: Object.keys(counts),
      datasets: [{
        data: Object.values(counts),
        backgroundColor: ['#4f8cff','#22c55e','#f59e0b','#a78bfa','#f472b6'].slice(0, Object.keys(counts).length),
        borderWidth: 2,
        borderColor: '#111318'
      }]
    };
  }, [transactions]);

  const advanceSchedule = [
    { label: '1st · 15 Jun', pct: 15, date: '2024-06-15' },
    { label: '2nd · 15 Sep', pct: 45, date: '2024-09-15' },
    { label: '3rd · 15 Dec', pct: 75, date: '2024-12-15' },
    { label: 'Final · 15 Mar', pct: 100, date: '2025-03-15' },
  ];

  const pct = metrics.totalSell > 0 ? ((metrics.profit / metrics.totalSell) * 100).toFixed(0) : 0;
  const riskColor = metrics.riskScore >= 70 ? 'var(--red)' : metrics.riskScore >= 40 ? 'var(--amber)' : 'var(--green)';

  return (
    <div className="page active">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-sub">Financial Year 2024–25 (AY 2025–26)</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>↻ Refresh</button>
      </div>

      <div className="metrics-grid">
        <div className="metric" style={{'--metric-color': 'var(--accent)'}}>
          <div className="metric-label">Total Declared Sells</div>
          <div className="metric-value">{fmtShort(metrics.totalSell)}</div>
          <div className="metric-sub"><span className="metric-badge badge-blue">{metrics.sellsCount} sell txns</span></div>
        </div>
        <div className="metric" style={{'--metric-color': 'var(--green)'}}>
          <div className="metric-label">Taxable Profit (VDA)</div>
          <div className="metric-value">{fmtShort(metrics.profit)}</div>
          <div className="metric-sub"><span className="metric-badge badge-green">+{pct}% gain</span></div>
        </div>
        <div className="metric" style={{'--metric-color': 'var(--accent)'}}>
          <div className="metric-label">Est. Tax Liability</div>
          <div className="metric-value" style={{ color: 'var(--accent)' }}>{fmtShort(metrics.net)}</div>
          <div className="metric-sub"><span className="metric-badge badge-blue">30% flat + 4% cess</span></div>
        </div>
        <div className="metric" style={{'--metric-color': riskColor}}>
          <div className="metric-label">Compliance Risk</div>
          <div className="metric-value" style={{ color: riskColor }}>{Math.round(metrics.riskScore)}/100</div>
          <div className="metric-sub">
            <span className={`metric-badge ${metrics.riskScore >= 70 ? 'badge-red' : metrics.riskScore >= 40 ? 'badge-amber' : 'badge-green'}`}>
              {metrics.riskScore >= 70 ? 'High' : metrics.riskScore >= 40 ? 'Medium' : 'Low'} Risk
            </span>
          </div>
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-title">Monthly Realized Volume</div>
          <div style={{ height: '220px' }}>
            <Bar data={monthlyData} options={{ responsive: true, maintainAspectRatio: false, plugins:{ legend: { display: false } } }} />
          </div>
        </div>
        <div className="card">
          <div className="card-title">Alert & Advance Tax Center</div>
          <div style={{ marginBottom: '16px' }}>
            {advanceSchedule.map(s => {
              const amt = Math.round(metrics.net * s.pct / 100);
              const past = new Date(s.date) < new Date();
              return (
                <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text2)' }}>{s.label}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`metric-badge ${past ? 'badge-red' : 'badge-blue'}`}>{past ? 'Overdue' : 'Upcoming'}</span>
                    <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text)' }}>{fmt(amt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div>
            {metrics.p2pCount > 0 && (
              <div className="notif notif-high">
                <div className="notif-dot"></div>
                <div><strong>High P2P Activity</strong> — {metrics.p2pCount} P2P actions elevate bank freeze risks.</div>
              </div>
            )}
            <div className="notif notif-medium">
              <div className="notif-dot"></div>
              <div><strong>AIS Mismatch Found</strong> — Discrepancies exist. Review AIS Matcher.</div>
            </div>
            <div className="notif notif-low">
              <div className="notif-dot"></div>
              <div><strong>TDS Credit Available</strong> — ₹{metrics.totalTDS.toLocaleString()} TDS available for ITR credit.</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Token Distribution (Sells)</div>
          <div style={{ height: '200px' }}>
            <Doughnut data={coinDist} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>
    </div>
  );
}
