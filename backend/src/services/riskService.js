/**
 * CryptoTax Shield — Risk Engine Service
 * AI-powered freeze and compliance risk scoring
 *
 * Analyzes transaction patterns to predict:
 * 1. Bank account freeze probability
 * 2. IT scrutiny risk
 * 3. AIS mismatch risk
 */

const RISK_WEIGHTS = {
  p2pVolume: 25,
  p2pFrequency: 15,
  itrFilingStatus: 20,
  unknownBankCredits: 10,
  tdsMismatch: 10,
  largeTransactions: 10,
  aisConformance: 10,
};

const RISK_THRESHOLDS = {
  p2p: { low: 5, medium: 15, high: 25 },
  singleTransaction: { medium: 500000, high: 1000000 },
  totalSells: { itNotice: 500000, scrutiny: 2000000 },
  tdsShortfall: { medium: 5000, high: 20000 },
};

/**
 * Calculate comprehensive risk score (0-100)
 * Higher = more risk
 */
const calculateRiskScore = (transactions, user, aisData = null) => {
  const scores = {};
  const flags = [];
  const recommendations = [];

  const sells = transactions.filter(t => ['SELL', 'P2P'].includes(t.type));
  const p2pTxns = transactions.filter(t => t.type === 'P2P');
  const totalSells = sells.reduce((sum, t) => sum + (t.sellValue || 0), 0);
  const totalTDS = sells.reduce((sum, t) => sum + (t.tdsDeducted || 0), 0);

  // ─── 1. P2P Volume Risk ──────────────────────────────────────────────────
  const p2pCount = p2pTxns.length;
  const p2pValue = p2pTxns.reduce((sum, t) => sum + (t.sellValue || 0), 0);
  const p2pValueRatio = totalSells > 0 ? p2pValue / totalSells : 0;

  if (p2pCount >= RISK_THRESHOLDS.p2p.high) {
    scores.p2pVolume = RISK_WEIGHTS.p2pVolume;
    flags.push({ level: 'HIGH', code: 'EXCESSIVE_P2P', message: `${p2pCount} P2P transactions detected — highest bank freeze trigger in India` });
    recommendations.push({ priority: 1, action: 'Reduce P2P transactions immediately', detail: 'Switch to exchange withdrawals. Current P2P count triggers automatic bank monitoring.' });
  } else if (p2pCount >= RISK_THRESHOLDS.p2p.medium) {
    scores.p2pVolume = Math.round(RISK_WEIGHTS.p2pVolume * 0.6);
    flags.push({ level: 'MEDIUM', code: 'HIGH_P2P', message: `${p2pCount} P2P transactions — moderate freeze risk` });
  } else {
    scores.p2pVolume = Math.round(RISK_WEIGHTS.p2pVolume * (p2pCount / RISK_THRESHOLDS.p2p.high));
  }

  // P2P frequency (rapid movement)
  if (p2pCount > 5) {
    const p2pDates = p2pTxns.map(t => new Date(t.date)).sort((a, b) => a - b);
    const daysBetween = p2pDates.length > 1
      ? (p2pDates[p2pDates.length - 1] - p2pDates[0]) / (1000 * 60 * 60 * 24)
      : 365;
    const avgDaysBetween = daysBetween / p2pCount;
    scores.p2pFrequency = avgDaysBetween < 7 ? RISK_WEIGHTS.p2pFrequency : Math.round(RISK_WEIGHTS.p2pFrequency * (7 / Math.max(avgDaysBetween, 1)));
  } else {
    scores.p2pFrequency = 0;
  }

  // ─── 2. ITR Filing Risk ──────────────────────────────────────────────────
  const hasFiledITR = user?.itrFiled || false;
  if (totalSells > RISK_THRESHOLDS.totalSells.scrutiny && !hasFiledITR) {
    scores.itrFilingStatus = RISK_WEIGHTS.itrFilingStatus;
    flags.push({ level: 'HIGH', code: 'ITR_NOT_FILED', message: `₹${(totalSells / 100000).toFixed(1)}L in crypto sells with no ITR — immediate scrutiny trigger` });
    recommendations.push({ priority: 1, action: 'File ITR-2 immediately', detail: 'File with Schedule VDA before July 31. Late filing attracts ₹5,000 penalty + 1% interest/month.' });
  } else if (totalSells > RISK_THRESHOLDS.totalSells.itNotice && !hasFiledITR) {
    scores.itrFilingStatus = Math.round(RISK_WEIGHTS.itrFilingStatus * 0.6);
    flags.push({ level: 'MEDIUM', code: 'ITR_RECOMMENDED', message: 'Crypto income above ₹5L — ITR filing strongly recommended' });
  } else {
    scores.itrFilingStatus = hasFiledITR ? 0 : Math.round(RISK_WEIGHTS.itrFilingStatus * 0.2);
  }

  // ─── 3. Large Transactions ───────────────────────────────────────────────
  const largeTxns = sells.filter(t => t.sellValue >= RISK_THRESHOLDS.singleTransaction.high);
  const mediumTxns = sells.filter(t => t.sellValue >= RISK_THRESHOLDS.singleTransaction.medium && t.sellValue < RISK_THRESHOLDS.singleTransaction.high);

  if (largeTxns.length > 0) {
    scores.largeTransactions = RISK_WEIGHTS.largeTransactions;
    flags.push({ level: 'MEDIUM', code: 'LARGE_TRANSACTIONS', message: `${largeTxns.length} transaction(s) above ₹10L — bank will auto-report under PMLA` });
    recommendations.push({ priority: 2, action: 'Prepare source of funds documentation', detail: 'For transactions > ₹10L, have ITR, bank statements, and exchange history ready.' });
  } else if (mediumTxns.length > 0) {
    scores.largeTransactions = Math.round(RISK_WEIGHTS.largeTransactions * 0.5);
  } else {
    scores.largeTransactions = 0;
  }

  // ─── 4. TDS Mismatch ────────────────────────────────────────────────────
  const expectedTDS = sells
    .filter(t => t.sellValue > 10000)
    .reduce((sum, t) => sum + (t.sellValue * 0.01), 0);
  const tdsShortfall = Math.max(0, expectedTDS - totalTDS);

  if (tdsShortfall > RISK_THRESHOLDS.tdsShortfall.high) {
    scores.tdsMismatch = RISK_WEIGHTS.tdsMismatch;
    flags.push({ level: 'HIGH', code: 'TDS_SHORTFALL', message: `₹${Math.round(tdsShortfall).toLocaleString('en-IN')} TDS not deducted — will appear in 26AS mismatch` });
    recommendations.push({ priority: 2, action: 'Verify TDS on all exchange transactions', detail: 'Download Form 26AS and cross-verify TDS with each exchange.' });
  } else if (tdsShortfall > RISK_THRESHOLDS.tdsShortfall.medium) {
    scores.tdsMismatch = Math.round(RISK_WEIGHTS.tdsMismatch * 0.5);
  } else {
    scores.tdsMismatch = 0;
  }

  // ─── 5. AIS Conformance ─────────────────────────────────────────────────
  if (aisData) {
    const aisDiff = Math.abs((aisData.reportedSells || 0) - totalSells);
    const diffPercent = totalSells > 0 ? aisDiff / totalSells : 0;

    if (diffPercent > 0.15) {
      scores.aisConformance = RISK_WEIGHTS.aisConformance;
      flags.push({ level: 'HIGH', code: 'AIS_MISMATCH', message: `${(diffPercent * 100).toFixed(1)}% mismatch with AIS data — notice likely` });
      recommendations.push({ priority: 1, action: 'Respond to AIS feedback portal', detail: 'Log into incometax.gov.in > AIS > Submit Feedback with explanation within 15 days.' });
    } else if (diffPercent > 0.05) {
      scores.aisConformance = Math.round(RISK_WEIGHTS.aisConformance * 0.5);
      flags.push({ level: 'LOW', code: 'MINOR_AIS_MISMATCH', message: `${(diffPercent * 100).toFixed(1)}% minor AIS discrepancy — reconcile to be safe` });
    } else {
      scores.aisConformance = 0;
    }
  } else {
    scores.aisConformance = 3; // Unknown — small risk for not having AIS data
  }

  // ─── 6. Unknown Bank Credits ─────────────────────────────────────────────
  const unknownCredits = p2pTxns.filter(t => !t.walletAddress && !t.exchange).length;
  scores.unknownBankCredits = Math.min(
    RISK_WEIGHTS.unknownBankCredits,
    Math.round((unknownCredits / Math.max(transactions.length, 1)) * RISK_WEIGHTS.unknownBankCredits * 2)
  );

  if (unknownCredits > 5) {
    flags.push({ level: 'MEDIUM', code: 'UNKNOWN_COUNTERPARTY', message: `${unknownCredits} P2P transactions from unknown counterparties` });
  }

  // ─── Final Score ──────────────────────────────────────────────────────────
  const totalScore = Object.values(scores).reduce((sum, s) => sum + s, 0);
  const normalizedScore = Math.min(100, Math.round(totalScore));

  const riskLevel = normalizedScore >= 70 ? 'HIGH' : normalizedScore >= 40 ? 'MEDIUM' : 'LOW';
  const riskColor = riskLevel === 'HIGH' ? '#E24B4A' : riskLevel === 'MEDIUM' ? '#EF9F27' : '#639922';

  recommendations.sort((a, b) => a.priority - b.priority);

  return {
    score: normalizedScore,
    level: riskLevel,
    color: riskColor,
    scores,
    flags: flags.sort((a, b) => {
      const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      return order[a.level] - order[b.level];
    }),
    recommendations: recommendations.slice(0, 5),
    summary: {
      totalSells: Math.round(totalSells),
      p2pCount,
      p2pValue: Math.round(p2pValue),
      largeTxns: largeTxns.length,
      tdsShortfall: Math.round(tdsShortfall),
      expectedTDS: Math.round(expectedTDS),
    },
  };
};

/**
 * Freeze probability predictor
 */
const predictFreezeProbability = (riskScore, transactions) => {
  const p2pCount = transactions.filter(t => t.type === 'P2P').length;
  const totalSells = transactions.reduce((s, t) => s + (t.sellValue || 0), 0);

  let probability = riskScore * 0.6;

  if (p2pCount > 20) probability += 20;
  if (totalSells > 5000000) probability += 10;
  if (p2pCount > 30) probability += 15;

  return {
    probability: Math.min(99, Math.round(probability)),
    level: probability > 60 ? 'HIGH' : probability > 30 ? 'MEDIUM' : 'LOW',
  };
};

module.exports = { calculateRiskScore, predictFreezeProbability, RISK_THRESHOLDS };
