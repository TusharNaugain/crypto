import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

export default function AIChat() {
  const [messages, setMessages] = useState([
    { role: 'ai', content: "Hello! I'm your CryptoTax Shield AI Advisor. How can I help you regarding Indian VDA tax rules, ITR-2 filing, or bank freeze notices today?", time: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // In a real MERN backend, we route this to /api/ai/chat
      const res = await axios.post('/api/ai/generate', { prompt: userMsg.content });
      setMessages(prev => [...prev, { role: 'ai', content: res.data.response || res.data.data.response, time: new Date() }]);
    } catch (err) {
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'ai', content: "MERN Backend connection failed. Placeholder response: For Section 115BBH queries, please remember VDAs are taxed at a flat 30% with no loss set-off.", time: new Date() }]);
      }, 1000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page active" style={{ height: 'calc(100vh - 120px)' }}>
      <div className="page-header" style={{ marginBottom: '16px' }}>
        <h1 className="page-title">AI Tax Advisor</h1>
        <p className="page-sub">Trained on Income Tax Act 1961, Section 115BBH, and latest CBDT circulars</p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--surface)', border: '1px solid rgba(79,140,255,0.15)' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {messages.map((msg, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{ fontSize: '11px', color: 'var(--text3)', marginBottom: '6px', padding: '0 4px', fontWeight: 500, letterSpacing: '0.03em' }}>
                {msg.role === 'user' ? 'You' : 'Tax AI'} • {msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div style={{
                background: msg.role === 'user' ? 'linear-gradient(135deg, var(--accent), #7c3aed)' : 'rgba(30, 34, 41, 0.65)',
                color: '#fff',
                padding: '14px 18px',
                borderRadius: msg.role === 'user' ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                maxWidth: '85%',
                fontSize: '13.5px',
                lineHeight: 1.6,
                border: msg.role === 'ai' ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(255,255,255,0.15)',
                boxShadow: msg.role === 'user' ? '0 8px 24px rgba(79,140,255,0.25)' : '0 4px 20px rgba(0,0,0,0.3)',
                backdropFilter: msg.role === 'ai' ? 'blur(12px)' : 'none',
              }}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <div style={{ background: 'var(--surface2)', color: 'var(--text)', padding: '12px 16px', borderRadius: '8px' }}>
                <span className="spinner"></span> Typing...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div style={{ padding: '16px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', marginBottom: '16px', paddingBottom: '4px', whiteSpace: 'nowrap' }}>
            <div className="quick-pill" onClick={() => setInput('AIS mismatch notice aaya hai. Kya karna hai?')}>📋 AIS notice help</div>
            <div className="quick-pill" onClick={() => setInput('Advance tax kaise calculate karein?')}>💰 Advance tax</div>
            <div className="quick-pill" onClick={() => setInput('P2P transactions pe kya tax lagta hai India mein?')}>🔄 P2P tax rules</div>
            <div className="quick-pill" onClick={() => setInput('ITR-2 mein Schedule VDA kaise fill karein?')}>📝 ITR filing steps</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              placeholder="Ask about crypto tax, bank freezes, or ITR filing..." 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              style={{ 
                flex: 1,
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 14px',
                color: 'var(--text)',
                fontSize: '13px',
                fontFamily: '"DM Sans", sans-serif',
                outline: 'none',
              }}
            />
            <button className="btn btn-primary" onClick={sendMessage} disabled={loading || !input.trim()}>
              Send Ask
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
