/**
 * Seed script — creates demo user + transactions for testing
 * Run: node src/utils/seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

const DEMO_TRANSACTIONS = [
  { type: 'BUY', coin: 'BTC', coinAmount: 0.05, sellValue: 0, costBasis: 210000, tdsDeducted: 0, exchange: 'WazirX', date: '2024-08-15' },
  { type: 'BUY', coin: 'ETH', coinAmount: 0.8, sellValue: 0, costBasis: 95000, tdsDeducted: 0, exchange: 'CoinDCX', date: '2024-09-20' },
  { type: 'SELL', coin: 'BTC', coinAmount: 0.02, sellValue: 140000, costBasis: 84000, tdsDeducted: 1400, exchange: 'WazirX', date: '2025-01-12' },
  { type: 'SELL', coin: 'ETH', coinAmount: 0.5, sellValue: 180000, costBasis: 95000, tdsDeducted: 1800, exchange: 'CoinDCX', date: '2025-01-28' },
  { type: 'P2P', coin: 'USDT', coinAmount: 50000, sellValue: 50000, costBasis: 49800, tdsDeducted: 0, exchange: 'P2P', date: '2025-02-05' },
  { type: 'SELL', coin: 'BTC', coinAmount: 0.03, sellValue: 200000, costBasis: 126000, tdsDeducted: 2000, exchange: 'WazirX', date: '2025-02-10' },
  { type: 'P2P', coin: 'USDT', coinAmount: 120000, sellValue: 120000, costBasis: 118000, tdsDeducted: 0, exchange: 'P2P', date: '2025-02-19' },
  { type: 'SELL', coin: 'BNB', coinAmount: 5, sellValue: 95000, costBasis: 62000, tdsDeducted: 950, exchange: 'Binance', date: '2025-03-03' },
  { type: 'SELL', coin: 'MATIC', coinAmount: 15000, sellValue: 42000, costBasis: 28000, tdsDeducted: 420, exchange: 'Binance', date: '2025-03-15' },
  { type: 'P2P', coin: 'USDT', coinAmount: 75000, sellValue: 75000, costBasis: 74200, tdsDeducted: 0, exchange: 'P2P', date: '2025-03-20' },
  { type: 'BUY', coin: 'BTC', coinAmount: 0.04, sellValue: 0, costBasis: 180000, tdsDeducted: 0, exchange: 'WazirX', date: '2025-03-22' },
  { type: 'SELL', coin: 'ETH', coinAmount: 0.3, sellValue: 130000, costBasis: 65000, tdsDeducted: 1300, exchange: 'CoinDCX', date: '2025-04-01' },
  { type: 'SELL', coin: 'BTC', coinAmount: 0.025, sellValue: 242426, costBasis: 190000, tdsDeducted: 2424, exchange: 'WazirX', date: '2025-04-18' },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cryptotax_shield');
    console.log('✅ Connected to MongoDB');

    // Clear existing demo data
    await User.deleteMany({ email: 'demo@cryptotaxshield.in' });

    // Create demo user
    const user = await User.create({
      name: 'Rahul Sharma',
      email: 'demo@cryptotaxshield.in',
      password: 'Demo@12345',
      pan: 'ABCDE1234F',
      phone: '9876543210',
      financialYear: '2024-25',
      plan: 'pro',
      planExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      aisData: { reportedSells: 1410000, reportedTDS: 9894, transactionCount: 11 },
    });

    // Delete existing transactions for this user
    await Transaction.deleteMany({ userId: user._id });

    // Create transactions
    const txns = DEMO_TRANSACTIONS.map(t => ({ ...t, userId: user._id }));
    await Transaction.insertMany(txns);

    console.log(`✅ Created demo user: demo@cryptotaxshield.in / Demo@12345`);
    console.log(`✅ Created ${txns.length} transactions`);
    console.log('\n🚀 Ready to test! Login with:');
    console.log('   Email: demo@cryptotaxshield.in');
    console.log('   Password: Demo@12345');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
};

seed();
