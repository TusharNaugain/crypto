/**
 * CryptoTax Shield — All Route Definitions
 * Combined routes file for clarity
 */

const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/errorMiddleware');
const taxService = require('../services/taxService');
const riskService = require('../services/riskService');
const aiService = require('../services/aiService');
const logger = require('../utils/logger');

// ─── Auth Routes ──────────────────────────────────────────────────────────────
const authRouter = express.Router();

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

authRouter.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('name').trim().notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const { name, email, password, pan, phone } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ success: false, error: 'Email already registered.' });

    const user = await User.create({ name, email, password, pan, phone });
    const token = generateToken(user._id);

    res.status(201).json({ success: true, token, user: { id: user._id, name, email, plan: 'free' } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }
    user.lastLogin = new Date();
    user.loginCount += 1;
    await user.save();
    const token = generateToken(user._id);
    res.json({ success: true, token, user: { id: user._id, name: user.name, email, plan: user.plan, pan: user.pan } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

authRouter.get('/me', protect, async (req, res) => {
  res.json({ success: true, user: req.user });
});

authRouter.put('/profile', protect, async (req, res) => {
  try {
    const updates = ['name', 'pan', 'phone', 'financialYear', 'notifications'];
    const updateData = {};
    updates.forEach(field => { if (req.body[field] !== undefined) updateData[field] = req.body[field]; });
    const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ─── Dashboard Routes ─────────────────────────────────────────────────────────
const dashboardRouter = express.Router();
dashboardRouter.use(protect);

dashboardRouter.get('/summary', async (req, res) => {
  try {
    const fy = req.query.fy || req.user.financialYear || '2024-25';
    const transactions = await Transaction.find({ userId: req.user._id, financialYear: fy });

    const taxSummary = taxService.calculateAggregateTax(transactions);
    const riskAnalysis = riskService.calculateRiskScore(transactions, req.user, req.user.aisData);
    const freezeProbability = riskService.predictFreezeProbability(riskAnalysis.score, transactions);

    // Monthly sell breakdown
    const monthlySells = {};
    transactions.filter(t => t.type === 'SELL' || t.type === 'P2P').forEach(t => {
      const month = new Date(t.date).toLocaleString('en-IN', { month: 'short' });
      monthlySells[month] = (monthlySells[month] || 0) + (t.sellValue || 0);
    });

    // Coin breakdown
    const coinStats = taxSummary.coinBreakdown || [];

    res.json({
      success: true,
      data: {
        financialYear: fy,
        user: { name: req.user.name, pan: req.user.pan, plan: req.user.plan },
        tax: taxSummary,
        risk: riskAnalysis,
        freeze: freezeProbability,
        monthlySells,
        coinStats,
        notifications: generateNotifications(taxSummary, riskAnalysis),
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

const generateNotifications = (tax, risk) => {
  const notifs = [];
  if (risk.flags) {
    risk.flags.slice(0, 3).forEach(flag => {
      notifs.push({
        type: flag.level.toLowerCase(),
        title: flag.code.replace(/_/g, ' '),
        message: flag.message,
        code: flag.code,
      });
    });
  }
  if (tax.tdsShortfall > 0) {
    notifs.push({ type: 'warning', title: 'TDS Shortfall', message: `₹${tax.tdsShortfall.toLocaleString('en-IN')} TDS not yet deducted` });
  }
  return notifs;
};

// ─── Transaction Routes ───────────────────────────────────────────────────────
const transactionRouter = express.Router();
transactionRouter.use(protect);

transactionRouter.get('/', async (req, res) => {
  try {
    const { fy, type, coin, page = 1, limit = 50, sort = '-date' } = req.query;
    const filter = { userId: req.user._id };
    if (fy) filter.financialYear = fy;
    if (type) filter.type = type;
    if (coin) filter.coin = coin.toUpperCase();

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, data: transactions, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

transactionRouter.post('/', [
  body('type').isIn(['BUY', 'SELL', 'P2P', 'TRANSFER', 'AIRDROP', 'MINING', 'STAKING']),
  body('coin').notEmpty().trim(),
  body('date').isISO8601(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const txn = await Transaction.create({ ...req.body, userId: req.user._id });
    res.status(201).json({ success: true, data: txn });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

transactionRouter.put('/:id', protect, async (req, res) => {
  try {
    const txn = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!txn) return res.status(404).json({ success: false, error: 'Transaction not found.' });
    res.json({ success: true, data: txn });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

transactionRouter.delete('/:id', protect, async (req, res) => {
  try {
    const txn = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!txn) return res.status(404).json({ success: false, error: 'Transaction not found.' });
    res.json({ success: true, message: 'Transaction deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Tax Routes ───────────────────────────────────────────────────────────────
const taxRouter = express.Router();
taxRouter.use(protect);

taxRouter.get('/calculate', async (req, res) => {
  try {
    const fy = req.query.fy || req.user.financialYear || '2024-25';
    const transactions = await Transaction.find({ userId: req.user._id, financialYear: fy });
    const result = taxService.calculateAggregateTax(transactions);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

taxRouter.post('/estimate', async (req, res) => {
  try {
    const { totalSells, strategy } = req.body;
    const result = taxService.estimateCostBasis(totalSells, strategy);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

taxRouter.post('/emi', async (req, res) => {
  try {
    const { totalTax, installments } = req.body;
    const result = taxService.calculateEMIPlan(totalTax, installments);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

taxRouter.post('/quick-calculate', async (req, res) => {
  try {
    const { sellValue, costBasis, tdsDeducted } = req.body;
    const result = taxService.calculateTransactionTax(sellValue, costBasis, tdsDeducted || 0);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Risk Routes ──────────────────────────────────────────────────────────────
const riskRouter = express.Router();
riskRouter.use(protect);

riskRouter.get('/score', async (req, res) => {
  try {
    const fy = req.query.fy || req.user.financialYear || '2024-25';
    const transactions = await Transaction.find({ userId: req.user._id, financialYear: fy });
    const result = riskService.calculateRiskScore(transactions, req.user, req.user.aisData);
    const freeze = riskService.predictFreezeProbability(result.score, transactions);
    res.json({ success: true, data: { ...result, freezeProbability: freeze } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── AIS Routes ───────────────────────────────────────────────────────────────
const aisRouter = express.Router();
aisRouter.use(protect);

aisRouter.get('/match', async (req, res) => {
  try {
    const fy = req.query.fy || req.user.financialYear || '2024-25';
    const transactions = await Transaction.find({ userId: req.user._id, financialYear: fy, type: { $in: ['SELL', 'P2P'] } });

    const declaredSells = transactions.reduce((s, t) => s + (t.sellValue || 0), 0);
    const declaredTDS = transactions.reduce((s, t) => s + (t.tdsDeducted || 0), 0);
    const aisData = req.user.aisData || { reportedSells: 0, reportedTDS: 0 };

    const mismatch = {
      sells: { declared: Math.round(declaredSells), ais: aisData.reportedSells || 0, diff: Math.round(Math.abs(declaredSells - (aisData.reportedSells || 0))), match: Math.abs(declaredSells - (aisData.reportedSells || 0)) < 1000 },
      tds: { declared: Math.round(declaredTDS), ais: aisData.reportedTDS || 0, diff: Math.round(Math.abs(declaredTDS - (aisData.reportedTDS || 0))), match: Math.abs(declaredTDS - (aisData.reportedTDS || 0)) < 100 },
      txCount: { declared: transactions.length, ais: aisData.transactionCount || 0, diff: Math.abs(transactions.length - (aisData.transactionCount || 0)), match: transactions.length === (aisData.transactionCount || 0) },
    };

    const hasMismatch = !mismatch.sells.match || !mismatch.tds.match || !mismatch.txCount.match;

    res.json({ success: true, data: { mismatch, hasMismatch, declared: { sells: Math.round(declaredSells), tds: Math.round(declaredTDS), count: transactions.length }, aisData } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

aisRouter.put('/update', protect, async (req, res) => {
  try {
    const { reportedSells, reportedTDS, transactionCount } = req.body;
    await User.findByIdAndUpdate(req.user._id, {
      'aisData.reportedSells': reportedSells,
      'aisData.reportedTDS': reportedTDS,
      'aisData.transactionCount': transactionCount,
      'aisData.lastSyncAt': new Date(),
    });
    res.json({ success: true, message: 'AIS data updated.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

aisRouter.post('/generate-response', protect, async (req, res) => {
  try {
    const mismatchData = req.body;
    const result = await aiService.generateAISResponseLetter(mismatchData, req.user);
    res.json({ success: true, data: { letter: result.message } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── ITR Routes ───────────────────────────────────────────────────────────────
const itrRouter = express.Router();
itrRouter.use(protect);

itrRouter.get('/schedule-vda', async (req, res) => {
  try {
    const fy = req.query.fy || req.user.financialYear || '2024-25';
    const transactions = await Transaction.find({ userId: req.user._id, financialYear: fy });
    const taxData = taxService.calculateAggregateTax(transactions);

    const scheduleVDA = {
      financialYear: fy,
      pan: req.user.pan,
      fullValueOfConsideration: taxData.sellValue,
      costOfAcquisition: taxData.costBasis,
      incomeFromVDA: taxData.profit,
      taxU115BBH: taxData.baseTax,
      cessAmount: taxData.cess,
      totalTax: taxData.totalTax,
      tdsCredit: taxData.tdsCredit,
      netPayable: taxData.netPayable,
      advanceTaxSchedule: taxData.advanceTax,
      coinWiseBreakdown: taxData.coinBreakdown,
      filingNotes: [
        'Use ITR-2 form (not ITR-1)',
        'Fill Schedule VDA under Capital Gains section',
        'Each coin/exchange can be listed separately',
        'TDS u/s 194S auto-appears in Form 26AS — verify before filing',
        'Deadline: July 31 (or October 31 with CA audit)',
      ],
    };

    res.json({ success: true, data: scheduleVDA });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

itrRouter.post('/generate-instructions', protect, async (req, res) => {
  try {
    const taxSummary = req.body;
    const result = await aiService.generateITRInstructions(taxSummary);
    if (result.success && result.message) {
      return res.json({ success: true, data: { instructions: result.message } });
    }
    // AI unavailable — return structured fallback
    const fmt = (n) => n ? '₹' + Math.round(n).toLocaleString('en-IN') : '₹0';
    return res.json({
      success: true,
      data: {
        instructions: `Step-by-step ITR-2 Filing Guide (FY 2024-25):

1. Visit incometax.gov.in and log in with your PAN + Aadhaar OTP.
2. Go to e-File → Income Tax Returns → File Income Tax Return.
3. Select Assessment Year 2025-26 and choose ITR-2 form.
4. In Part B – TTI, find 'Schedule VDA' (Virtual Digital Assets).
5. Enter Full Value of Consideration (total sell value): ${fmt(taxSummary.totalSell)}
6. Enter Cost of Acquisition: ${fmt(taxSummary.totalCost)}
7. The portal auto-computes Income from VDA: ${fmt(taxSummary.profit)}
8. Tax @ 30% = ${fmt(taxSummary.base)} + Cess @ 4% = ${fmt(taxSummary.cess)}
9. In Schedule TDS, verify TDS credit of ${fmt(taxSummary.totalTDS)} against Form 26AS.
10. Net Tax Payable after TDS credit: ${fmt(taxSummary.net)}
11. If advance tax was missed, interest u/s 234B and 234C will be added automatically.
12. E-verify using Aadhaar OTP within 30 days of filing to complete the process.

⚠️ Deadline: July 31, 2025. Consult a CA if unsure.`
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── AI Chat Routes ───────────────────────────────────────────────────────────
const chatRouter = express.Router();
chatRouter.use(protect);

chatRouter.post('/message', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, error: 'Messages array required.' });
    }

    // Get user's financial context
    const fy = req.user.financialYear || '2024-25';
    const transactions = await Transaction.find({ userId: req.user._id, financialYear: fy }).limit(100);
    const financialSummary = taxService.calculateAggregateTax(transactions);
    const riskScore = riskService.calculateRiskScore(transactions, req.user).score;

    const result = await aiService.chat(messages, {
      financialSummary,
      riskScore,
      plan: req.user.plan,
    });

    if (!result.success) {
      return res.status(503).json({ success: false, error: result.error });
    }

    res.json({ success: true, data: { message: result.message, usage: result.usage } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

chatRouter.post('/unfreeze-letter', protect, async (req, res) => {
  try {
    const result = await aiService.generateBankUnfreezeLetter(req.user);
    res.json({ success: true, data: { letter: result.message } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Price Routes ─────────────────────────────────────────────────────────────
const priceRouter = express.Router();
priceRouter.use(protect);

priceRouter.get('/live', async (req, res) => {
  try {
    const coins = (req.query.coins || 'bitcoin,ethereum,tether,binancecoin,matic-network').split(',');
    const axios = require('axios');
    const response = await axios.get(`${process.env.COINGECKO_API_URL}/simple/price`, {
      params: { ids: coins.join(','), vs_currencies: 'inr,usd', include_24hr_change: true },
      timeout: 5000,
    });
    res.json({ success: true, data: response.data, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(200).json({ success: true, data: { error: 'Price API unavailable', fallback: true } });
  }
});

// ─── Notification Routes ──────────────────────────────────────────────────────
const notificationRouter = express.Router();
notificationRouter.use(protect);

notificationRouter.get('/', async (req, res) => {
  try {
    const fy = req.user.financialYear || '2024-25';
    const transactions = await Transaction.find({ userId: req.user._id, financialYear: fy });
    const taxSummary = taxService.calculateAggregateTax(transactions);
    const riskAnalysis = riskService.calculateRiskScore(transactions, req.user);

    const notifications = [];
    riskAnalysis.flags.forEach(flag => {
      notifications.push({ id: flag.code, type: flag.level.toLowerCase(), title: flag.code.replace(/_/g, ' '), message: flag.message, timestamp: new Date() });
    });

    if (taxSummary.netPayable > 10000) {
      const now = new Date();
      const deadline = new Date(`${new Date().getFullYear()}-07-31`);
      const daysLeft = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
      if (daysLeft > 0 && daysLeft < 90) {
        notifications.push({ id: 'ITR_DEADLINE', type: 'warning', title: 'ITR Filing Deadline', message: `${daysLeft} days left to file ITR. Tax payable: ₹${taxSummary.netPayable.toLocaleString('en-IN')}`, timestamp: new Date() });
      }
    }

    res.json({ success: true, data: notifications });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Logger ───────────────────────────────────────────────────────────────────
module.exports = {
  authRoutes: authRouter,
  dashboardRoutes: dashboardRouter,
  transactionRoutes: transactionRouter,
  taxRoutes: taxRouter,
  riskRoutes: riskRouter,
  aisRoutes: aisRouter,
  itrRoutes: itrRouter,
  chatRoutes: chatRouter,
  priceRoutes: priceRouter,
  notificationRoutes: notificationRouter,
};
