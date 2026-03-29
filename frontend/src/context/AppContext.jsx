import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [user, setUser] = useState({ name: 'Rahul Sharma', plan: 'Pro Plan', initial: 'RS', financialYear: '2024-25' });
  const [loading, setLoading] = useState(true);

  // Fallback mock data in case backend is not running yet
  const mockTxns = [
    {_id:'1', date:'2024-08-15', type:'BUY', coin:'BTC', exchange:'WazirX', sellValue:0, costBasis:210000, tdsDeducted:0, notes:'Initial buy'},
    {_id:'2', date:'2024-09-20', type:'BUY', coin:'ETH', exchange:'CoinDCX', sellValue:0, costBasis:95000, tdsDeducted:0, notes:''},
    {_id:'3', date:'2025-01-12', type:'SELL', coin:'BTC', exchange:'WazirX', sellValue:140000, costBasis:84000, tdsDeducted:1400, notes:''},
    {_id:'4', date:'2025-01-28', type:'SELL', coin:'ETH', exchange:'CoinDCX', sellValue:180000, costBasis:95000, tdsDeducted:1800, notes:''},
    {_id:'5', date:'2025-02-05', type:'P2P', coin:'USDT', exchange:'P2P', sellValue:50000, costBasis:49800, tdsDeducted:0, notes:'Peer transfer'},
    {_id:'6', date:'2025-02-10', type:'SELL', coin:'BTC', exchange:'WazirX', sellValue:200000, costBasis:126000, tdsDeducted:2000, notes:''},
    {_id:'7', date:'2025-02-19', type:'P2P', coin:'USDT', exchange:'P2P', sellValue:120000, costBasis:118000, tdsDeducted:0, notes:'P2P sale'},
    {_id:'8', date:'2025-03-03', type:'SELL', coin:'BNB', exchange:'Binance', sellValue:95000, costBasis:62000, tdsDeducted:950, notes:''},
    {_id:'9', date:'2025-03-15', type:'SELL', coin:'MATIC', exchange:'Binance', sellValue:42000, costBasis:28000, tdsDeducted:420, notes:''},
    {_id:'10', date:'2025-03-20', type:'P2P', coin:'USDT', exchange:'P2P', sellValue:75000, costBasis:74200, tdsDeducted:0, notes:'P2P sell'},
    {_id:'11', date:'2025-04-01', type:'SELL', coin:'ETH', exchange:'CoinDCX', sellValue:130000, costBasis:65000, tdsDeducted:1300, notes:''},
    {_id:'12', date:'2025-04-18', type:'SELL', coin:'BTC', exchange:'WazirX', sellValue:242426, costBasis:190000, tdsDeducted:2424, notes:''},
  ];

  const fetchTransactions = async () => {
    try {
      // Mock auth token if needed, usually managed in auth context
      const res = await axios.get('/api/transactions?limit=100');
      if (res.data && res.data.success) {
        setTransactions(res.data.data);
      }
    } catch (err) {
      console.error('API failed, using fallback data', err);
      if (transactions.length === 0) setTransactions(mockTxns);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const addTransaction = async (txn) => {
    try {
      const payload = { ...txn, financialYear: user.financialYear };
      const res = await axios.post('/api/transactions', payload);
      if (res.data && res.data.success) {
        setTransactions([res.data.data, ...transactions]);
        return true;
      }
    } catch (err) {
      console.error('Failed to add, falling back to local', err);
      // Fallback
      setTransactions([{ _id: Date.now().toString(), ...txn }, ...transactions]);
      return true;
    }
  };

  const deleteTransaction = async (id) => {
    try {
      await axios.delete(`/api/transactions/${id}`);
      setTransactions(transactions.filter(t => t._id !== id));
    } catch (err) {
      setTransactions(transactions.filter(t => t._id !== id));
    }
  };

  const showToast = (msg, type = 'info') => {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = `toast toast-${type} show`;
    setTimeout(() => t.classList.remove('show'), 3000);
  };

  return (
    <AppContext.Provider value={{ transactions, user, loading, addTransaction, deleteTransaction, showToast, refresh: fetchTransactions }}>
      {children}
    </AppContext.Provider>
  );
}

export const useAppContext = () => useContext(AppContext);
