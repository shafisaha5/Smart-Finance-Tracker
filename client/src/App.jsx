import { useState, useEffect, useCallback } from 'react';
import { api, setToken, hasToken } from './api';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend, CartesianGrid,
} from 'recharts';

const CATEGORIES = [
  'Salary', 'Business', 'Freelance', 'Food', 'Rent', 'Transport',
  'Shopping', 'Bills', 'Health', 'Entertainment', 'Education', 'Travel', 'Other',
];
const CHART_COLORS = ['#5758d8', '#13a879', '#f0a33a', '#e45c68', '#3d9edb', '#9067d8', '#d16aab', '#80a944'];
const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(Number(value) || 0);
const localMonth = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const transactionMonth = (date) => String(date || '').slice(0, 7);
const monthTitle = (value) => {
  if (!value) return '';
  const [year, month] = value.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};
const dateTitle = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value || '') : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await api(`/auth/${mode}`, 'POST', form);
      setToken(result.token);
      onLogin(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="brand brand-light"><span className="brand-mark">₹</span><span>Smart Finance Tracker</span></div>
        <div className="showcase-copy">
          <span className="eyebrow eyebrow-light">PERSONAL FINANCE, MADE CLEAR</span>
          <h1>Make every rupee<br />work with purpose.</h1>
          <p>Track your monthly cash flow, understand your spending habits and see where your finances are heading.</p>
        </div>
        <div className="showcase-points">
          <div><span className="point-icon">↗</span><span><b>Monthly insights</b><small>Income, expenses and savings at a glance</small></span></div>
          <div><span className="point-icon">◷</span><span><b>Financial outlook</b><small>Understand your next steps with forecasts</small></span></div>
          <div><span className="point-icon">✓</span><span><b>One clear picture</b><small>Your financial information in one place</small></span></div>
        </div>
        <div className="showcase-decoration decoration-one" />
        <div className="showcase-decoration decoration-two" />
      </section>

      <section className="auth-side">
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-heading">
            <span className="eyebrow">WELCOME {mode === 'login' ? 'BACK' : 'ABOARD'}</span>
            <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
            <p>{mode === 'login' ? 'Enter your details to continue to your dashboard.' : 'Create an account to start tracking your finances.'}</p>
          </div>
          {mode === 'register' && (
            <label>Full name<input autoComplete="name" placeholder="Enter your name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          )}
          <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
          <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} placeholder="At least 6 characters" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
          {error && <div className="error">{error}</div>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<span>→</span></button>
          <p className="auth-switch">{mode === 'login' ? 'New to Smart Finance?' : 'Already have an account?'} <button type="button" className="text-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        </form>
        <p className="auth-footnote">Your personal finance workspace · Secure account access</p>
      </section>
    </main>
  );
}

function Profile({ user, onSaved }) {
  const profile = user.profile || {};
  const [form, setForm] = useState({
    monthlyIncome: profile.monthlyIncome || '',
    savings: profile.savings || '',
    debt: profile.debt || '',
    monthlyDebtPayment: profile.monthlyDebtPayment || '',
    goalName: profile.goalName || '',
    goalAmount: profile.goalAmount || '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fields = [
    ['monthlyIncome', 'Expected monthly income'],
    ['savings', 'Current savings'],
    ['debt', 'Total outstanding debt'],
    ['monthlyDebtPayment', 'Monthly debt payment'],
    ['goalName', 'Savings goal name', 'text'],
    ['goalAmount', 'Savings goal target'],
  ];

  const save = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const updated = await api('/auth/profile', 'PUT', form);
      onSaved(updated);
      setMessage('Financial profile saved successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <details className="panel profile-panel">
      <summary className="panel-summary"><span><span className="section-icon">◎</span><span><b>Financial profile</b><small>Update your income, savings, debt and goal details</small></span></span><span className="summary-action">Edit profile <span>⌄</span></span></summary>
      <form className="profile-form" onSubmit={save}>
        <div className="form-grid">
          {fields.map(([key, label, type]) => (
            <label key={key}>{label}<input type={type || 'number'} min={type === 'text' ? undefined : '0'} step="any" value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>
          ))}
        </div>
        {message && <p className="success-message">{message}</p>}
        {error && <div className="error">{error}</div>}
        <button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
      </form>
    </details>
  );
}

function TransactionForm({ onAdded }) {
  const blank = () => ({ type: 'expense', category: 'Food', customCategory: '', amount: '', date: localDate(), note: '' });
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const add = async (event) => {
    event.preventDefault();
    setError('');
    const category = form.category === 'Other' ? form.customCategory.trim() : form.category;
    if (!category) {
      setError('Enter a name for your custom category.');
      return;
    }
    if (!(Number(form.amount) > 0)) {
      setError('Enter an amount greater than zero.');
      return;
    }
    setSaving(true);
    try {
      await api('/transactions', 'POST', {
        type: form.type,
        category,
        amount: Number(form.amount),
        date: form.date,
        note: form.note,
      });
      setForm(blank());
      await onAdded();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel" id="add-transaction">
      <div className="panel-heading"><div><span className="eyebrow">KEEP YOUR RECORDS UP TO DATE</span><h2>Add transaction</h2><p>Record income or an expense in a few simple steps.</p></div><span className="heading-icon">＋</span></div>
      <form onSubmit={add}>
        <div className="form-grid">
          <label>Transaction type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select></label>
          <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value, customCategory: '' })}>{CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
          {form.category === 'Other' && <label className="custom-category-field">Custom category name<input autoFocus maxLength={50} placeholder="e.g. Pet care, gifts, repairs" value={form.customCategory} onChange={(event) => setForm({ ...form, customCategory: event.target.value })} required /></label>}
          <label>Amount (₹)<input type="number" min="0.01" step="0.01" placeholder="Enter amount" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></label>
          <label>Date<input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required /></label>
          <label className="form-full">Note <span className="optional-label">Optional</span><input maxLength={200} placeholder="Add a short description" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></label>
        </div>
        {error && <div className="error">{error}</div>}
        <button className="button button-primary" disabled={saving}>{saving ? 'Saving transaction…' : '＋ Add transaction'}</button>
      </form>
    </section>
  );
}

function MetricCard({ label, value, tone, detail, icon }) {
  return <article className={`metric-card ${tone || ''}`}><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><strong>{value}</strong>{detail && <small>{detail}</small>}</article>;
}

function RiskPanel({ risk }) {
  return (
    <section className="panel risk-panel">
      <div className="panel-heading compact-heading"><div><span className="eyebrow">MONTHLY CHECK-IN</span><h2>Financial health assessment</h2></div><span className={`risk-pill ${risk.level.toLowerCase()}`}>{risk.level} risk</span></div>
      <div className="risk-score-line"><div className="risk-track"><div className={`risk-progress ${risk.level.toLowerCase()}`} style={{ width: `${risk.score}%` }} /></div><b>{risk.score}<small>/100</small></b></div>
      <p className="risk-caption">Risk indicators based on the selected month's activity and your financial profile.</p>
      <ul className="insight-list">{risk.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
    </section>
  );
}

function Insights({ data, selectedMonth }) {
  if (!data) return <div className="panel loading-panel">Calculating your monthly insights…</div>;
  const summary = data.summary;
  const metrics = [
    { label: 'Income this month', value: money(summary.income), tone: 'tone-income', icon: '↙', detail: `${summary.transactionCount} recorded transaction${summary.transactionCount === 1 ? '' : 's'}` },
    { label: 'Expenses this month', value: money(summary.expense), tone: 'tone-expense', icon: '↗', detail: 'Total recorded outflow' },
    { label: 'Net cash flow', value: money(summary.net), tone: summary.net >= 0 ? 'tone-balance' : 'tone-expense', icon: '◈', detail: 'Income minus expenses' },
    { label: 'Savings rate', value: `${summary.savingsRate.toFixed(1)}%`, tone: 'tone-rate', icon: '％', detail: 'Based on this month' },
    { label: 'Emergency fund', value: `${summary.emergencyMonths.toFixed(1)} mo`, tone: 'tone-savings', icon: '▣', detail: 'Estimated expense coverage' },
    { label: 'Debt-to-income', value: `${summary.debtToIncome.toFixed(1)}%`, tone: 'tone-debt', icon: '⇄', detail: 'Monthly debt payment ratio' },
  ];

  return (
    <>
      <section className="metrics-grid">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </section>

      <div className="dashboard-grid dashboard-grid-main">
        <section className="panel chart-panel chart-wide">
          <div className="panel-heading"><div><span className="eyebrow">YEAR AT A GLANCE</span><h2>Monthly income vs expenses</h2><p>Every month in {data.selectedYear}, including months with no transactions.</p></div><span className="heading-icon">▥</span></div>
          <div className="chart-area"><ResponsiveContainer width="100%" height={285}><BarChart data={data.monthly} barGap={5} margin={{ top: 12, right: 12, left: 0, bottom: 2 }}>
            <CartesianGrid stroke="#edf0f6" vertical={false} />
            <XAxis dataKey="monthLabel" axisLine={false} tickLine={false} tick={{ fill: '#7b8498', fontSize: 12 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#7b8498', fontSize: 11 }} tickFormatter={(value) => value >= 100000 ? `${(value / 100000).toFixed(1)}L` : value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value} width={48} />
            <Tooltip formatter={(value) => money(value)} labelFormatter={(label) => `${label} ${data.selectedYear}`} contentStyle={{ border: '1px solid #e6eaf2', borderRadius: 12, boxShadow: '0 8px 24px rgba(21,32,56,.10)' }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
            <Bar dataKey="income" name="Income" fill="#16a879" radius={[5, 5, 0, 0]} maxBarSize={24} />
            <Bar dataKey="expense" name="Expenses" fill="#e35d68" radius={[5, 5, 0, 0]} maxBarSize={24} />
          </BarChart></ResponsiveContainer></div>
        </section>

        <section className="panel chart-panel">
          <div className="panel-heading"><div><span className="eyebrow">SPENDING BREAKDOWN</span><h2>{monthTitle(selectedMonth)}</h2><p>Where this month's expenses went.</p></div><span className="heading-icon">◔</span></div>
          {data.categories.length ? <>
            <div className="chart-area pie-area"><ResponsiveContainer width="100%" height={235}><PieChart>
              <Pie data={data.categories} dataKey="value" nameKey="name" innerRadius={57} outerRadius={88} paddingAngle={3} stroke="none">
                {data.categories.map((item, index) => <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(value) => money(value)} contentStyle={{ border: '1px solid #e6eaf2', borderRadius: 12 }} />
              <Legend verticalAlign="bottom" height={34} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            </PieChart></ResponsiveContainer></div>
            <div className="category-list">{data.categories.slice(0, 4).map((category, index) => <div className="category-row" key={category.name}><span><i style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />{category.name}</span><b>{money(category.value)}</b></div>)}</div>
          </> : <div className="empty-chart"><span>◔</span><b>No expenses recorded</b><p>Add an expense in {monthTitle(selectedMonth)} to see your category breakdown.</p></div>}
        </section>
      </div>

      <div className="dashboard-grid">
        <RiskPanel risk={data.risk} />
        <section className="panel chart-panel forecast-panel">
          <div className="panel-heading"><div><span className="eyebrow">FORWARD LOOK</span><h2>Next 6 months balance estimate</h2><p>Illustrative projection using recent monthly averages.</p></div><span className="heading-icon">⌁</span></div>
          <div className="chart-area"><ResponsiveContainer width="100%" height={225}><LineChart data={data.projection} margin={{ top: 12, right: 12, left: 2, bottom: 0 }}>
            <CartesianGrid stroke="#edf0f6" strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#7b8498', fontSize: 12 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#7b8498', fontSize: 10 }} tickFormatter={(value) => value >= 100000 ? `${(value / 100000).toFixed(1)}L` : value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value} width={45} />
            <Tooltip formatter={(value) => money(value)} contentStyle={{ border: '1px solid #e6eaf2', borderRadius: 12 }} />
            <Line type="monotone" dataKey="balance" name="Estimated balance" stroke="#5758d8" strokeWidth={3} dot={{ r: 4, fill: '#5758d8', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
          </LineChart></ResponsiveContainer></div>
        </section>
      </div>

      <section className="panel recommendations-panel">
        <div className="panel-heading"><div><span className="eyebrow">SUGGESTED NEXT STEPS</span><h2>Monthly recommendations</h2><p>Practical reminders based on {monthTitle(selectedMonth)}.</p></div><span className="heading-icon">✦</span></div>
        <div className="recommendation-list">{data.recommendations.map((recommendation, index) => <div className="recommendation-item" key={recommendation}><span>{String(index + 1).padStart(2, '0')}</span><p>{recommendation}</p></div>)}</div>
        {data.goal && <div className="goal-note"><span>◎</span><p><b>{data.goal.name}</b><br />{data.goal.remaining === 0 ? 'Your savings goal has been reached.' : `${money(data.goal.remaining)} remaining. `}{data.goal.monthsToGoal === 0 ? '' : data.goal.monthsToGoal ? `At this month's net savings, approximately ${data.goal.monthsToGoal} month(s) to go.` : 'This goal is not reachable at the current month’s net cash flow.'}</p></div>}
      </section>
    </>
  );
}

function TransactionList({ transactions, selectedMonth, onDelete }) {
  const visibleTransactions = transactions
    .filter((transaction) => transactionMonth(transaction.date) === selectedMonth)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <section className="panel transaction-panel" id="transactions">
      <div className="panel-heading"><div><span className="eyebrow">MONTHLY ACTIVITY</span><h2>Transactions</h2><p>{visibleTransactions.length} transaction(s) recorded in {monthTitle(selectedMonth)}.</p></div><span className="heading-icon">⇄</span></div>
      {visibleTransactions.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Type</th><th className="amount-cell">Amount</th><th /></tr></thead>
        <tbody>{visibleTransactions.map((transaction) => <tr key={transaction._id}>
          <td>{dateTitle(transaction.date)}</td><td><span className="category-tag">{transaction.category}</span></td><td>{transaction.note || <span className="muted-cell">—</span>}</td>
          <td><span className={`type-label ${transaction.type}`}>{transaction.type === 'income' ? 'Income' : 'Expense'}</span></td>
          <td className={`amount-cell ${transaction.type}`}>{transaction.type === 'income' ? '+' : '−'}{money(transaction.amount)}</td>
          <td><button className="icon-button delete-button" aria-label="Delete transaction" title="Delete transaction" onClick={() => onDelete(transaction._id)}>×</button></td>
        </tr>)}</tbody></table></div> : <div className="empty-table"><span>▤</span><b>No transactions for this month</b><p>Choose another month or add your first transaction.</p></div>}
    </section>
  );
}

function AnnualReport({ data }) {
  if (!data) return null;
  const { annual, monthly } = data;
  return (
    <section className="annual-report" id="annual-report">
      <div className="annual-heading"><div><span className="eyebrow eyebrow-light">YEAR-END SUMMARY</span><h2>{annual.year} annual report</h2><p>A consolidated view of all recorded transactions for the selected year.</p></div><span className="annual-icon">▤</span></div>
      <div className="annual-metrics">
        <div><span>Total income</span><b>{money(annual.income)}</b></div>
        <div><span>Total expenses</span><b>{money(annual.expense)}</b></div>
        <div><span>Net annual cash flow</span><b className={annual.net >= 0 ? 'annual-positive' : 'annual-negative'}>{money(annual.net)}</b></div>
        <div><span>Annual savings rate</span><b>{annual.savingsRate.toFixed(1)}%</b></div>
      </div>
      <div className="annual-table-wrap"><table className="annual-table"><thead><tr><th>Month</th><th>Income</th><th>Expenses</th><th>Net cash flow</th><th>Transactions</th></tr></thead>
        <tbody>{monthly.map((month) => <tr key={month.month}><td>{month.monthLabel}</td><td>{money(month.income)}</td><td>{money(month.expense)}</td><td className={month.net >= 0 ? 'annual-positive' : 'annual-negative'}>{money(month.net)}</td><td>{month.count}</td></tr>)}</tbody>
        <tfoot><tr><th>Total</th><th>{money(annual.income)}</th><th>{money(annual.expense)}</th><th className={annual.net >= 0 ? 'annual-positive' : 'annual-negative'}>{money(annual.net)}</th><th>{monthly.reduce((sum, month) => sum + month.count, 0)}</th></tr></tfoot>
      </table></div>
      <p className="annual-footnote">Months without transactions are included as ₹0. This report totals recorded transactions only.</p>
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!hasToken());
  const [transactions, setTransactions] = useState([]);
  const [insights, setInsights] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(localMonth());
  const [pageError, setPageError] = useState('');
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user && !hasToken()) return;
    setLoading(true);
    setPageError('');
    try {
      const [transactionData, insightData] = await Promise.all([
        api('/transactions'),
        api(`/insights?month=${encodeURIComponent(selectedMonth)}`),
      ]);
      setTransactions(transactionData);
      setInsights(insightData);
    } catch (error) {
      setPageError(error.message || 'Unable to load your financial data.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, user]);

  useEffect(() => {
    if (!hasToken()) return;
    api('/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  const logout = () => {
    setToken(null);
    setUser(null);
    setTransactions([]);
    setInsights(null);
  };

  const deleteTransaction = async (id) => {
    if (!window.confirm('Delete this transaction? This action cannot be undone.')) return;
    try {
      await api(`/transactions/${id}`, 'DELETE');
      await refresh();
    } catch (error) {
      setPageError(error.message);
    }
  };

  if (!ready) return <div className="app-loading"><div className="loading-spinner" />Loading your finance workspace…</div>;
  if (!user) return <Auth onLogin={setUser} />;

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="#top"><span className="brand-mark">₹</span><span>Smart Finance <b>Tracker</b></span></a>
        <nav className="top-nav"><a href="#overview">Overview</a><a href="#transactions">Transactions</a><a href="#annual-report">Yearly report</a></nav>
        <div className="user-menu"><span className="avatar">{(user.name || 'U').slice(0, 1).toUpperCase()}</span><span className="user-name">{user.name}</span><button className="logout-button" onClick={logout}>Logout</button></div>
      </header>

      <main className="main-content" id="top">
        <div className="welcome-row" id="overview">
          <div><span className="eyebrow">YOUR MONEY, IN FOCUS</span><h1>Welcome back, {user.name?.split(' ')[0] || 'there'}.</h1><p>Here is your financial overview, one month at a time.</p></div>
          <label className="month-picker-label">Viewing month<input type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} /></label>
        </div>

        {pageError && <div className="error page-error">{pageError}<button className="text-button" onClick={refresh}>Retry</button></div>}
        <Profile user={user} onSaved={(updatedUser) => setUser(updatedUser)} />

        <div className="section-title-row"><div><span className="eyebrow">MONTHLY OVERVIEW</span><h2>{monthTitle(selectedMonth)}</h2></div><span className="live-indicator">● {loading ? 'Updating' : 'Up to date'}</span></div>
        <Insights data={insights} selectedMonth={selectedMonth} />

        <div className="transaction-grid">
          <TransactionForm onAdded={refresh} />
          <div className="transaction-side-note"><span className="side-note-icon">✦</span><h3>Small entries make a clearer picture.</h3><p>Record transactions on the date they happen. Your monthly charts and yearly report update automatically.</p><div className="side-note-rule" /><small>Tip: Choose “Other” to enter your own category.</small></div>
        </div>
        <TransactionList transactions={transactions} selectedMonth={selectedMonth} onDelete={deleteTransaction} />
        <AnnualReport data={insights} />
        <footer className="app-footer">Smart Finance Tracker <span>·</span> Personal finance overview and planning</footer>
      </main>
    </div>
  );
}
