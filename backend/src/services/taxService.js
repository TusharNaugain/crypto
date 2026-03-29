/**
 * CryptoTax Shield — Tax Calculation Service
 * Implements India VDA tax rules (Section 115BBH)
 *
 * Rules:
 * - Flat 30% tax on all VDA profits
 * - 4% Health & Education Cess on tax
 * - No loss offset against other income
 * - No deductions allowed (except cost of acquisition)
 * - TDS u/s 194S: 1% TDS on sells > ₹10,000
 * - No carry forward of losses (post Apr 2022)
 */

const TAX_RATE = 0.30;
const CESS_RATE = 0.04;
const TDS_RATE = 0.01;
const TDS_THRESHOLD = 10000;

/**
 * Calculate tax for a single transaction
 */
const calculateTransactionTax = (sellValue, costBasis, tdsDeducted = 0) => {
  const profit = Math.max(0, sellValue - costBasis);
  const taxableAmount = profit;
  const baseTax = taxableAmount * TAX_RATE;
  const cess = baseTax * CESS_RATE;
  const totalTax = baseTax + cess;
  const netPayable = Math.max(0, totalTax - tdsDeducted);

  return {
    sellValue: Math.round(sellValue),
    costBasis: Math.round(costBasis),
    profit: Math.round(profit),
    taxableAmount: Math.round(taxableAmount),
    baseTax: Math.round(baseTax),
    cess: Math.round(cess),
    totalTax: Math.round(totalTax),
    tdsCredit: Math.round(tdsDeducted),
    netPayable: Math.round(netPayable),
    effectiveRate: sellValue > 0 ? ((totalTax / sellValue) * 100).toFixed(2) : 0,
  };
};

/**
 * Calculate aggregate tax for all transactions in a FY
 */
const calculateAggregateTax = (transactions) => {
  const sells = transactions.filter(t => ['SELL', 'P2P'].includes(t.type));
  const buys = transactions.filter(t => t.type === 'BUY');

  let totalSellValue = 0;
  let totalCostBasis = 0;
  let totalProfit = 0;
  let totalTDS = 0;
  let coinBreakdown = {};

  sells.forEach(txn => {
    totalSellValue += txn.sellValue || 0;
    totalCostBasis += txn.costBasis || 0;
    totalTDS += txn.tdsDeducted || 0;
    totalProfit += Math.max(0, (txn.sellValue || 0) - (txn.costBasis || 0));

    if (!coinBreakdown[txn.coin]) {
      coinBreakdown[txn.coin] = { sells: 0, cost: 0, profit: 0, txCount: 0 };
    }
    coinBreakdown[txn.coin].sells += txn.sellValue || 0;
    coinBreakdown[txn.coin].cost += txn.costBasis || 0;
    coinBreakdown[txn.coin].profit += Math.max(0, (txn.sellValue || 0) - (txn.costBasis || 0));
    coinBreakdown[txn.coin].txCount += 1;
  });

  const baseTax = totalProfit * TAX_RATE;
  const cess = baseTax * CESS_RATE;
  const totalTax = baseTax + cess;
  const netPayable = Math.max(0, totalTax - totalTDS);

  const tax = {
    sellValue: Math.round(totalSellValue),
    costBasis: Math.round(totalCostBasis),
    profit: Math.round(totalProfit),
    taxableAmount: Math.round(totalProfit),
    baseTax: Math.round(baseTax),
    cess: Math.round(cess),
    totalTax: Math.round(totalTax),
    tdsCredit: Math.round(totalTDS),
    netPayable: Math.round(netPayable),
    effectiveRate: totalSellValue > 0 ? ((totalTax / totalSellValue) * 100).toFixed(2) : 0,
  };

  // Advance tax schedule
  const advanceTax = calculateAdvanceTax(tax.totalTax);

  // TDS liability (what exchanges should have deducted)
  const expectedTDS = sells
    .filter(t => t.sellValue > TDS_THRESHOLD)
    .reduce((sum, t) => sum + (t.sellValue * TDS_RATE), 0);

  return {
    ...tax,
    totalTransactions: transactions.length,
    sellTransactions: sells.length,
    buyTransactions: buys.length,
    expectedTDS: Math.round(expectedTDS),
    tdsShortfall: Math.max(0, Math.round(expectedTDS - totalTDS)),
    advanceTax,
    coinBreakdown: Object.entries(coinBreakdown).map(([coin, data]) => ({
      coin,
      ...data,
      sells: Math.round(data.sells),
      cost: Math.round(data.cost),
      profit: Math.round(data.profit),
    })).sort((a, b) => b.profit - a.profit),
    section115BBH: {
      applicable: totalSellValue > 0,
      section: '115BBH',
      rate: '30% + 4% cess',
      noLossOffset: true,
      noDeductions: true,
    },
  };
};

/**
 * Advance tax schedule (mandatory if tax > ₹10,000)
 */
const calculateAdvanceTax = (totalTax, financialYear = '2024-25') => {
  const fy = parseInt(financialYear.split('-')[0]);

  const schedule = [
    { installment: 1, dueDate: `${fy}-06-15`, percentage: 15, label: '1st installment' },
    { installment: 2, dueDate: `${fy}-09-15`, percentage: 45, label: '2nd installment' },
    { installment: 3, dueDate: `${fy}-12-15`, percentage: 75, label: '3rd installment' },
    { installment: 4, dueDate: `${fy + 1}-03-15`, percentage: 100, label: 'Final installment' },
  ];

  const today = new Date();
  let cumulativePaid = 0;

  return schedule.map(inst => {
    const amount = Math.round((totalTax * inst.percentage) / 100);
    const incrementalAmount = amount - cumulativePaid;
    cumulativePaid = amount;
    const isPast = new Date(inst.dueDate) < today;

    return {
      ...inst,
      amount,
      incrementalAmount,
      isPast,
      status: isPast ? 'overdue' : 'upcoming',
      interestIfMissed: isPast ? Math.round(incrementalAmount * 0.01) : 0,
    };
  });
};

/**
 * AI-based cost estimator (when user has no records)
 * Uses market-based heuristics for Indian crypto market
 */
const estimateCostBasis = (totalSells, strategy = 'moderate') => {
  const strategies = {
    conservative: { multiplier: 0.72, label: 'Conservative', description: 'Safe for scrutiny — assumes 72% of sell as cost' },
    moderate: { multiplier: 0.65, label: 'Moderate', description: 'Balanced — assumes 65% of sell as cost' },
    aggressive: { multiplier: 0.58, label: 'Aggressive', description: 'Maximises deduction — higher audit risk' },
  };

  const results = {};
  Object.entries(strategies).forEach(([key, config]) => {
    const estimatedCost = Math.round(totalSells * config.multiplier);
    const profit = Math.max(0, totalSells - estimatedCost);
    const tax = calculateTransactionTax(totalSells, estimatedCost);
    results[key] = {
      ...config,
      estimatedCost,
      profit,
      taxLiability: tax.totalTax,
      savings: Math.round((totalSells * 0.58 - estimatedCost) * 0.312), // relative savings
    };
  });

  return results;
};

/**
 * EMI payment planner
 */
const calculateEMIPlan = (totalTax, installments = 6) => {
  const monthly = Math.ceil(totalTax / installments);
  const plan = [];

  const startDate = new Date();
  startDate.setDate(1);
  startDate.setMonth(startDate.getMonth() + 1);

  for (let i = 0; i < installments; i++) {
    const dueDate = new Date(startDate);
    dueDate.setMonth(dueDate.getMonth() + i);
    plan.push({
      installment: i + 1,
      amount: i === installments - 1 ? totalTax - (monthly * (installments - 1)) : monthly,
      dueDate: dueDate.toISOString().split('T')[0],
    });
  }

  return {
    totalTax,
    installments,
    monthlyAmount: monthly,
    plan,
    note: 'This is a self-imposed plan. Official tax must be paid by Mar 15 (advance tax) or July 31 (ITR filing deadline).',
  };
};

module.exports = {
  calculateTransactionTax,
  calculateAggregateTax,
  calculateAdvanceTax,
  estimateCostBasis,
  calculateEMIPlan,
  TAX_RATE,
  CESS_RATE,
  TDS_RATE,
};
