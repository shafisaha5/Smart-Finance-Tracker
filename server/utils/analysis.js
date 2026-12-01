const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

// Use the stored date's UTC calendar date so date-only values from an HTML
// input keep the same month after MongoDB serializes them.
const monthKey = (value) => {
  if (typeof value === 'string' && /^\d{4}-\d{2}/.test(value)) return value.slice(0, 7);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
};

const monthLabel = (key) => {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-IN', {
    month: 'short',
    timeZone: 'UTC',
  });
};

const average = (items, field) => items.length
  ? items.reduce((total, item) => total + item[field], 0) / items.length
  : 0;

function analyze(profile = {}, transactions = [], requestedMonth, requestedYear) {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const selectedMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedMonth || '')
    ? requestedMonth
    : currentMonth;
  const selectedYear = /^\d{4}$/.test(String(requestedYear || ''))
    ? Number(requestedYear)
    : Number(selectedMonth.slice(0, 4));
  const yearPrefix = `${selectedYear}-`;

  const normalized = transactions.map((transaction) => ({
    ...transaction.toObject?.() || transaction,
    amount: Number(transaction.amount) || 0,
    month: monthKey(transaction.date),
  })).filter((transaction) => transaction.month);

  const yearTransactions = normalized.filter((transaction) => transaction.month.startsWith(yearPrefix));
  const monthlyMap = new Map();

  yearTransactions.forEach((transaction) => {
    if (!monthlyMap.has(transaction.month)) {
      monthlyMap.set(transaction.month, { month: transaction.month, income: 0, expense: 0, count: 0 });
    }
    const bucket = monthlyMap.get(transaction.month);
    if (transaction.type === 'income') bucket.income += transaction.amount;
    if (transaction.type === 'expense') bucket.expense += transaction.amount;
    bucket.count += 1;
  });

  // Always return all 12 months so the chart and annual report don't drop
  // months that have no transactions.
  const monthly = Array.from({ length: 12 }, (_, index) => {
    const month = `${selectedYear}-${String(index + 1).padStart(2, '0')}`;
    const totals = monthlyMap.get(month) || { income: 0, expense: 0, count: 0 };
    return {
      month,
      monthLabel: monthLabel(month),
      income: round(totals.income),
      expense: round(totals.expense),
      net: round(totals.income - totals.expense),
      count: totals.count,
    };
  });

  const selectedTotals = monthlyMap.get(selectedMonth) || { income: 0, expense: 0, count: 0 };
  const income = round(selectedTotals.income);
  const expense = round(selectedTotals.expense);
  const net = round(income - expense);
  const savings = Number(profile.savings) || 0;
  const savingsRate = income > 0 ? (net / income) * 100 : 0;

  // Use the selected month's actual expense for emergency-fund coverage.
  // When that month has no expenses, fall back to the user's recent average
  // so a zero-activity month does not produce an infinite ratio.
  const monthsWithTransactions = normalized
    .filter((transaction) => transaction.month <= selectedMonth)
    .reduce((map, transaction) => {
      if (!map.has(transaction.month)) map.set(transaction.month, { income: 0, expense: 0, count: 0 });
      const item = map.get(transaction.month);
      if (transaction.type === 'income') item.income += transaction.amount;
      if (transaction.type === 'expense') item.expense += transaction.amount;
      item.count += 1;
      return map;
    }, new Map());

  const historical = [...monthsWithTransactions.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, values]) => ({ month, ...values }));
  const recent = historical.slice(-3);
  const estimatedExpense = average(recent, 'expense');
  const referenceExpense = expense > 0 ? expense : estimatedExpense;
  const emergencyMonths = referenceExpense > 0 ? savings / referenceExpense : (savings > 0 ? 99 : 0);

  const incomeForDebtRatio = income > 0 ? income : (Number(profile.monthlyIncome) || 0);
  const debtToIncome = incomeForDebtRatio > 0
    ? ((Number(profile.monthlyDebtPayment) || 0) / incomeForDebtRatio) * 100
    : 0;

  const previousMonthKey = (() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 2, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  })();
  const previousExpense = monthlyMap.get(previousMonthKey)?.expense || 0;
  const expenseGrowthPct = previousExpense > 0
    ? ((expense - previousExpense) / previousExpense) * 100
    : 0;

  // A risk score is based on the selected month's figures and profile values.
  let risk = 0;
  const reasons = [];
  if (selectedTotals.count === 0) {
    reasons.push('No transactions are recorded for this month yet. Add transactions for a more meaningful assessment.');
  } else {
    if (income > 0 && expense > 0) {
      if (savingsRate < 0) {
        risk += 40;
        reasons.push('This month you spent more than you earned.');
      } else if (savingsRate < 10) {
        risk += 25;
        reasons.push('This month\'s savings rate is below 10%.');
      } else if (savingsRate < 20) {
        risk += 10;
        reasons.push('This month\'s savings rate is below the 20% guideline.');
      }
    }
    if (emergencyMonths < 3) {
      risk += 25;
      reasons.push('Your emergency fund covers less than 3 months of expenses.');
    } else if (emergencyMonths < 6) {
      risk += 10;
      reasons.push('Your emergency fund covers less than 6 months of expenses.');
    }
    if (debtToIncome > 40) {
      risk += 25;
      reasons.push('Monthly debt payments exceed 40% of income.');
    } else if (debtToIncome > 20) {
      risk += 10;
      reasons.push('Monthly debt payments exceed 20% of income.');
    }
    if (expenseGrowthPct > 20) {
      risk += 10;
      reasons.push('Expenses increased by more than 20% compared with the previous month.');
    }
  }
  risk = Math.min(100, risk);
  const level = risk < 30 ? 'Low' : risk < 60 ? 'Medium' : 'High';
  if (!reasons.length) reasons.push('No major warning signals were found for this month.');

  // Rolling average of up to the last three recorded months, projected as
  // monthly balances for the next six months (not a yearly total).
  const projectionIncome = recent.length
    ? average(recent, 'income')
    : (Number(profile.monthlyIncome) || 0);
  const projectionExpense = recent.length
    ? average(recent, 'expense')
    : expense;
  const projection = [];
  let projectedBalance = savings;
  for (let index = 1; index <= 6; index += 1) {
    projectedBalance += projectionIncome - projectionExpense;
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1 + index, 1));
    const monthName = date.toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' });
    projection.push({ month: monthName, balance: round(projectedBalance) });
  }

  let goal = null;
  const goalAmount = Number(profile.goalAmount) || 0;
  if (goalAmount > 0) {
    const remaining = Math.max(0, goalAmount - savings);
    goal = {
      name: profile.goalName || 'Savings goal',
      amount: goalAmount,
      remaining,
      monthsToGoal: remaining === 0 ? 0 : net > 0 ? Math.ceil(remaining / net) : null,
    };
  }

  const categoryTotals = {};
  normalized
    .filter((transaction) => transaction.month === selectedMonth && transaction.type === 'expense')
    .forEach((transaction) => {
      const category = transaction.category || 'Other';
      categoryTotals[category] = (categoryTotals[category] || 0) + transaction.amount;
    });
  const categories = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name, value: round(value) }))
    .sort((a, b) => b.value - a.value);

  const recommendations = [];
  if (!selectedTotals.count) {
    recommendations.push('Add income and expense transactions for this month to generate monthly insights.');
  } else {
    if (income > 0 && savingsRate < 20) {
      recommendations.push(`Aim to save 20% of this month's income: ${round(income * 0.2)}.`);
    }
    if (referenceExpense > 0 && emergencyMonths < 6) {
      recommendations.push(`Work towards an emergency fund of ${round(referenceExpense * 6)} (six months of expenses).`);
    }
    if (debtToIncome > 20) {
      recommendations.push('Review monthly debt payments and prioritise reducing high-interest debt.');
    }
    const topCategory = categories[0];
    if (topCategory && expense > 0 && topCategory.value / expense > 0.4) {
      recommendations.push(`${topCategory.name} accounts for more than 40% of this month's expenses. Review this category for possible savings.`);
    }
  }
  if (goal && goal.monthsToGoal === null) {
    recommendations.push(`At this month's net savings rate, your goal "${goal.name}" is not currently on track.`);
  }
  if (!recommendations.length) recommendations.push('Your selected month looks positive. Continue tracking transactions consistently.');

  const annualIncome = round(monthly.reduce((total, item) => total + item.income, 0));
  const annualExpense = round(monthly.reduce((total, item) => total + item.expense, 0));
  const annualNet = round(annualIncome - annualExpense);

  return {
    selectedMonth,
    selectedYear,
    summary: {
      income,
      expense,
      net,
      savings,
      savingsRate: round(savingsRate),
      emergencyMonths: round(Math.min(emergencyMonths, 99)),
      debtToIncome: round(debtToIncome),
      transactionCount: selectedTotals.count,
    },
    risk: { score: risk, level, reasons },
    projection,
    goal,
    categories,
    monthly,
    annual: {
      year: selectedYear,
      income: annualIncome,
      expense: annualExpense,
      net: annualNet,
      savingsRate: annualIncome > 0 ? round((annualNet / annualIncome) * 100) : 0,
      monthsWithTransactions: monthly.filter((item) => item.count > 0).length,
    },
    recommendations,
  };
}

module.exports = { analyze };
