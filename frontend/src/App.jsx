import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar, Ticker } from './components/Layout';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import LivePrices from './pages/LivePrices';
import TaxCalculator from './pages/TaxCalculator';
import RiskEngine from './pages/RiskEngine';
import AISMatcher from './pages/AISMatcher';
import ITRGenerator from './pages/ITRGenerator';
import AIChat from './pages/AIChat';
import Pricing from './pages/Pricing';

// A simple global state mechanism or context could be added if needed
export default function App() {
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Ticker />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/prices" element={<LivePrices />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/tax" element={<TaxCalculator />} />
          <Route path="/risk" element={<RiskEngine />} />
          <Route path="/ais" element={<AISMatcher />} />
          <Route path="/itr" element={<ITRGenerator />} />
          <Route path="/chat" element={<AIChat />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <div id="toast" className="toast"></div>
    </div>
  );
}
