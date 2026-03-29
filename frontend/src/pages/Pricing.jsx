import React from 'react';
import { useAppContext } from '../context/AppContext';

export default function Pricing() {
  const { showToast } = useAppContext();

  return (
    <div className="page active">
      <div className="page-header">
        <h1 className="page-title">Plans & Pricing</h1>
        <p className="page-sub">Built for Indian crypto investors — first-time filers to power traders</p>
      </div>

      <div className="pricing-grid" style={{ marginBottom: '24px' }}>
        <div className="plan-card">
          <div className="plan-name">Free</div>
          <div className="plan-price">₹0</div>
          <div className="plan-period">forever · no credit card</div>
          <ul className="plan-features">
            <li>Basic tax calculator</li>
            <li>Up to 10 transactions</li>
            <li>ITR schedule preview</li>
            <li>Tax liability estimate</li>
          </ul>
          <button className="btn btn-ghost" style={{ width: '100%' }}>Current Plan</button>
        </div>
        
        <div className="plan-card featured">
          <div className="plan-featured-badge">MOST POPULAR</div>
          <div className="plan-name">Pro</div>
          <div className="plan-price">₹299<span>/mo</span></div>
          <div className="plan-period">or ₹2,499/year · save 30%</div>
          <ul className="plan-features">
            <li>Unlimited transactions</li>
            <li>AI cost estimator</li>
            <li>AIS reconciliation</li>
            <li>Risk engine + alerts</li>
            <li>TDS tracker</li>
            <li>Advance tax planner</li>
            <li>Exchange CSV import</li>
          </ul>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => showToast('Pro trial started! ✅', 'success')}>Start 7-Day Free Trial</button>
        </div>
        
        <div className="plan-card">
          <div className="plan-name">Premium</div>
          <div className="plan-price">₹999<span>/mo</span></div>
          <div className="plan-period">or ₹8,999/year · save 25%</div>
          <ul className="plan-features">
            <li>Everything in Pro</li>
            <li>Auto ITR-2 generation</li>
            <li>CA review + e-filing</li>
            <li>Bank freeze recovery kit</li>
            <li>Personal tax advisor</li>
            <li>Exchange API sync</li>
            <li>Priority 24/7 support</li>
          </ul>
          <button className="btn btn-ghost" style={{ width: '100%' }} onClick={() => showToast('Redirecting to Premium checkout...', 'info')}>Go Premium</button>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Full Tech Stack</div>
        <div className="grid-3" style={{ marginBottom: 0 }}>
          <div style={{ padding: '14px', background: 'var(--surface2)', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)', marginBottom: '8px' }}>Frontend</div>
            <div style={{ fontSize: '12px', color: 'var(--text3)', lineHeight: 2 }}>
              React 18 + Vite<br/>Tailwind / CSS Modules<br/>Framer Motion<br/>React Router v6<br/>Chart.js + react-chartjs-2
            </div>
          </div>
          <div style={{ padding: '14px', background: 'var(--surface2)', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)', marginBottom: '8px' }}>Backend</div>
            <div style={{ fontSize: '12px', color: 'var(--text3)', lineHeight: 2 }}>
              Node.js + Express<br/>MongoDB Mongoose<br/>Axios API Fetching<br/>Winston Logger<br/>Express Validator
            </div>
          </div>
          <div style={{ padding: '14px', background: 'var(--surface2)', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)', marginBottom: '8px' }}>Data & AI</div>
            <div style={{ fontSize: '12px', color: 'var(--text3)', lineHeight: 2 }}>
              MongoDB Atlas<br/>Anthropic Claude API<br/>CoinGecko Live APIs<br/>React Context API<br/>dotenv Management
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
