const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    required: true,
    enum: ['BUY', 'SELL', 'P2P', 'TRANSFER', 'AIRDROP', 'MINING', 'STAKING'],
  },
  coin: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
  },
  coinAmount: {
    type: Number,
    min: [0, 'Coin amount cannot be negative'],
  },
  sellValue: {
    type: Number,
    default: 0,
    min: [0, 'Sell value cannot be negative'],
  },
  costBasis: {
    type: Number,
    default: 0,
    min: [0, 'Cost basis cannot be negative'],
  },
  tdsDeducted: {
    type: Number,
    default: 0,
    min: [0, 'TDS cannot be negative'],
  },
  exchange: {
    type: String,
    enum: ['WazirX', 'CoinDCX', 'Binance', 'Coinbase', 'Kucoin', 'OKX', 'P2P', 'Other'],
    default: 'Other',
  },
  walletAddress: String,
  transactionHash: String,
  date: {
    type: Date,
    required: true,
    index: true,
  },
  financialYear: {
    type: String,
    required: true,
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters'],
  },
  // Computed fields (stored for performance)
  profit: {
    type: Number,
    default: 0,
  },
  taxLiability: {
    type: Number,
    default: 0,
  },
  // Risk flags
  isP2P: { type: Boolean, default: false },
  isSuspicious: { type: Boolean, default: false },
  riskFlags: [{
    type: String,
    enum: ['HIGH_VALUE', 'UNKNOWN_COUNTERPARTY', 'RAPID_MOVEMENT', 'NO_TDS', 'UNVERIFIED_EXCHANGE'],
  }],
  // AI enrichment
  aiEnriched: { type: Boolean, default: false },
  priceAtTransaction: Number,
  marketCapAtTransaction: Number,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// Virtual: profit calculation
transactionSchema.virtual('computedProfit').get(function() {
  if (this.type === 'BUY') return 0;
  return Math.max(0, this.sellValue - this.costBasis);
});

// Virtual: tax liability
transactionSchema.virtual('computedTax').get(function() {
  const profit = this.computedProfit;
  const tax = profit * 0.30;
  const cess = tax * 0.04;
  return Math.round(tax + cess);
});

// Pre-save: compute values and set flags
transactionSchema.pre('save', function(next) {
  this.profit = Math.max(0, this.sellValue - this.costBasis);
  const tax = this.profit * 0.30;
  this.taxLiability = Math.round(tax + (tax * 0.04));
  this.isP2P = this.type === 'P2P';

  // Auto-detect financial year
  const txDate = new Date(this.date);
  const year = txDate.getMonth() >= 3 ? txDate.getFullYear() : txDate.getFullYear() - 1;
  this.financialYear = `${year}-${String(year + 1).slice(2)}`;

  // Risk flagging
  this.riskFlags = [];
  if (this.sellValue > 500000) this.riskFlags.push('HIGH_VALUE');
  if (this.isP2P) this.riskFlags.push('UNKNOWN_COUNTERPARTY');
  if (this.sellValue > 0 && this.tdsDeducted === 0) this.riskFlags.push('NO_TDS');

  next();
});

// Indexes for performance
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, financialYear: 1 });
transactionSchema.index({ userId: 1, type: 1 });
transactionSchema.index({ userId: 1, coin: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
