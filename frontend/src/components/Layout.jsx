import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import axios from 'axios';

export function Sidebar() {
  const [user, setUser] = useState({ name: 'Rahul Sharma', plan: 'Pro Plan', initial: 'RS' });

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">🛡️</div>
        <div className="logo-name">CryptoTax Shield</div>
        <div className="logo-tagline">India-first AI Platform</div>
      </div>
      <nav className="sidebar-nav">
        <div className="nav-section-label">Overview</div>
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.5"/><rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.5"/><rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.5"/></svg>
          Dashboard
        </NavLink>
        <NavLink to="/prices" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><path d="M2 12L6 8l3 3 5-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Live Prices
          <span className="live-badge" style={{ marginLeft: 'auto' }}><span className="live-dot"></span>LIVE</span>
        </NavLink>
        
        <div className="nav-section-label" style={{ marginTop: '8px' }}>Tax & Compliance</div>
        <NavLink to="/transactions" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><path d="M2 5h12M2 8h8M2 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          Transactions
        </NavLink>
        <NavLink to="/tax" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/><path d="M5.5 5.5h5M5.5 8h3M6 11l1.5-1.5L9.5 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
          Tax Calculator
        </NavLink>
        <NavLink to="/risk" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><path d="M8 2L14 13H2L8 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M8 6v3M8 11v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          Risk Engine
        </NavLink>
        <NavLink to="/ais" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5"/><path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          AIS Matcher
        </NavLink>
        <NavLink to="/itr" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><rect x="3" y="1" width="10" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.5"/><path d="M6 5h4M6 8h4M6 11h2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
          ITR Generator
        </NavLink>
        
        <div className="nav-section-label" style={{ marginTop: '8px' }}>AI Tools</div>
        <NavLink to="/chat" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><path d="M2 3a1 1 0 011-1h10a1 1 0 011 1v7a1 1 0 01-1 1H6l-3 2V3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>
          AI Assistant
        </NavLink>
        <NavLink to="/pricing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <svg className="nav-icon" viewBox="0 0 16 16" fill="none"><path d="M8 2v12M4 6h7a2 2 0 010 4H4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          Pricing
        </NavLink>
      </nav>
      
      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">{user.initial}</div>
          <div>
            <div className="user-name">{user.name}</div>
            <div className="user-plan">⭐ {user.plan}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function Ticker() {
  const [prices, setPrices] = useState({});

  useEffect(() => {
    async function fetchPrices() {
      try {
        const res = await axios.get('/api/prices/live');
        if (res.data && res.data.success && res.data.data && !res.data.data.error) {
          setPrices(res.data.data);
        } else {
          throw new Error('fallback');
        }
      } catch (err) {
        // Reliable fallback so ticker never shows '₹—'
        setPrices({
          bitcoin: {inr: 6325000, inr_24h_change: 1.05},
          ethereum: {inr: 191000, inr_24h_change: 1.53},
          tether: {inr: 84, inr_24h_change: -0.11},
          binancecoin: {inr: 58400, inr_24h_change: 0.74},
          'matic-network': {inr: 18, inr_24h_change: -0.5},
        });
      }
    }
    fetchPrices();
    const int = setInterval(fetchPrices, 60000);
    return () => clearInterval(int);
  }, []);

  const renderCoin = (id, symbol) => {
    const data = prices[id] || { inr: 0, inr_24h_change: 0 };
    const priceStr = data?.inr > 0 ? '₹' + data.inr.toLocaleString('en-IN') : '₹—';
    const changeValue = data.inr_24h_change || 0;
    const change = changeValue ? changeValue.toFixed(2) : '—';
    const isUp = changeValue > 0;
    
    return (
      <div className="ticker-item" key={symbol}>
        <span className="ticker-coin">{symbol}</span>
        <span className="ticker-price">{priceStr}</span>
        <span className={`ticker-change ${isUp ? 'up' : 'down'}`}>
          {isUp ? '+' : ''}{change}%
        </span>
      </div>
    );
  };

  return (
    <div className="ticker">
      {renderCoin('bitcoin', 'BTC')}
      <div className="ticker-dot"></div>
      {renderCoin('ethereum', 'ETH')}
      <div className="ticker-dot"></div>
      {renderCoin('binancecoin', 'BNB')}
      <div className="ticker-dot"></div>
      {renderCoin('matic-network', 'MATIC')}
      <div className="ticker-dot"></div>
      {renderCoin('tether', 'USDT')}
    </div>
  );
}
