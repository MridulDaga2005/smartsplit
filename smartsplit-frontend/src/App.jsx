
import { useEffect, useState } from 'react';
import ExpenseInbox from './ExpenseInbox.jsx';
import FinanceChat from './FinanceChat.jsx';
import './App.css';

const API_BASE = 'http://localhost:8080/api';
const USER_ID = 1;

function App() {
  const [activePage, setActivePage] = useState('Dashboard');

  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const today = new Date();
  const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [expenseDate, setExpenseDate] = useState(localToday);
  const [categoryId, setCategoryId] = useState('');

  // Budget state
  const [budgetAmount, setBudgetAmount] = useState('');
  const [budgetYear, setBudgetYear] = useState(String(today.getFullYear()));
  const [budgetMonth, setBudgetMonth] = useState(
    String(today.getMonth() + 1)
  );
  const [budgetSummary, setBudgetSummary] = useState(undefined);
  const [dashboardBudget, setDashboardBudget] = useState(null);
  const budgetLoading = budgetSummary === undefined;
  const [budgetSubmitting, setBudgetSubmitting] = useState(false);
  const [budgetError, setBudgetError] = useState('');
  const [budgetSuccess, setBudgetSuccess] = useState('');

  // Reports state
  const [reportYear, setReportYear] = useState(String(today.getFullYear()));
  const [reportMonth, setReportMonth] = useState(
    String(today.getMonth() + 1)
  );
  const [reportData, setReportData] = useState([]);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');

  const menuItems = [
    { name: 'Dashboard', icon: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z' },
    { name: 'Transactions', icon: 'M3 7h17l-4-4 M21 17H4l4 4' },
    { name: 'Budgets', icon: 'M20 9V6H5a2 2 0 0 0-2 2v11h17v-5 M3 8V5l15-3v4 M21 10h-6v5h6z' },
    { name: 'Reports', icon: 'M4 20V9h3v11z M11 20V4h3v16z M18 20v-7h3v7z' },
    { name: 'Ask SmartSplit', icon: 'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3Z M19 2v6 M16 5h6' },
  ];

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  // Load expenses and categories for Dashboard and Transactions.
  useEffect(() => {
    if (activePage !== 'Transactions' && activePage !== 'Dashboard') {
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setError('');

      try {
        const [categoryResponse, expenseResponse] = await Promise.all([
          fetch(`${API_BASE}/categories`),
          fetch(`${API_BASE}/expenses/user/${USER_ID}`),
        ]);

        if (!categoryResponse.ok) {
          throw new Error('Could not load expense categories.');
        }

        if (!expenseResponse.ok) {
          throw new Error('Could not load your expenses.');
        }

        const categoryData = await categoryResponse.json();
        const expenseData = await expenseResponse.json();

        setCategories(categoryData);
        setExpenses(expenseData);

        if (categoryData.length > 0) {
          setCategoryId((current) =>
            current || String(categoryData[0].id)
          );
        }
      } catch (err) {
        setError(
          `${err.message} Make sure your Spring Boot backend is running.`
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [activePage]);

  // The dashboard always shows this month, independent of the Budgets page selection.
  const currentMonth = localToday.slice(0, 7);
  useEffect(() => {
    if (activePage !== 'Dashboard') return;
    const controller = new AbortController();
    const [year, month] = currentMonth.split('-');
    fetch(`${API_BASE}/budgets/user/${USER_ID}?year=${year}&month=${month}`, {
      signal: controller.signal,
    })
      .then(async response => {
        const data = await response.json();
        if (response.ok) return Number(data.amount);
        if (data.error === 'Budget not found for this month') return 0;
        throw new Error('Budget unavailable');
      })
      .then(amount => setDashboardBudget({ month: currentMonth, amount }))
      .catch(() => {
        if (!controller.signal.aborted) setDashboardBudget({ month: currentMonth, amount: null });
      });
    return () => controller.abort();
  }, [activePage, currentMonth]);

  // Undefined means pending, null means the selected month has no saved budget.
  useEffect(() => {
    if (activePage !== 'Budgets' || !budgetLoading) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function loadSummary() {
      try {
        const params = new URLSearchParams({ year: budgetYear, month: budgetMonth });
        const response = await fetch(
          API_BASE + '/budgets/user/' + USER_ID + '/summary?' + params,
          { signal }
        );
        const data = await response.json();
        if (signal.aborted) return;
        if (!response.ok && data.error !== 'Budget not found for this month') {
          throw new Error(data.error || 'Could not load this budget.');
        }
        setBudgetSummary(response.ok ? data : null);
        setBudgetAmount(response.ok ? String(data.budgetAmount ?? data.amount ?? '') : '');
      } catch (err) {
        if (signal.aborted) return;
        setBudgetError(err.message);
        setBudgetSummary(null);
        setBudgetAmount('');
      }
    }

    loadSummary();
    return () => controller.abort();
  }, [activePage, budgetYear, budgetMonth, budgetLoading]);

  // Load category-wise expense report for the selected month.
  useEffect(() => {
    if (activePage !== 'Reports') {
      return;
    }

    const loadReport = async () => {
      setReportLoading(true);
      setReportError('');
      setReportData([]);

      try {
        const response = await fetch(
          `${API_BASE}/expenses/user/${USER_ID}/category-summary?year=${reportYear}&month=${reportMonth}`
        );

        if (!response.ok) {
          throw new Error('Could not load the expense report.');
        }

        const data = await response.json();
        setReportData(data);
      } catch (err) {
        setReportError(
          `${err.message} Make sure your Spring Boot backend is running.`
        );
      } finally {
        setReportLoading(false);
      }
    };

    loadReport();
  }, [activePage, reportYear, reportMonth]);

  // Add an expense using the Spring Boot API.
  const saveExpense = async ({ amount, description, expenseDate, categoryId }) => {
    const response = await fetch(`${API_BASE}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Number(amount),
        description: description.trim(),
        expenseDate,
        userId: USER_ID,
        categoryId: Number(categoryId),
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || errorData?.message || 'Could not add the expense.');
    }

    const savedExpense = await response.json();
    setExpenses((current) => [savedExpense, ...current]);
  };

  const handleAddExpense = async (event) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!amount || Number(amount) <= 0) {
      setError('Please enter an amount greater than zero.');
      return;
    }

    if (!description.trim()) {
      setError('Please enter a description.');
      return;
    }

    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    setSubmitting(true);

    try {
      await saveExpense({ amount, description, expenseDate, categoryId });
      setAmount('');
      setDescription('');
      setExpenseDate(localToday);
      setSuccess('Expense added successfully!');
    } catch (err) {
      setError(
        `${err.message} Please check that the backend is running.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Save or update the selected month's budget.
  const handleSaveBudget = async (event) => {
    event.preventDefault();

    setBudgetError('');
    setBudgetSuccess('');

    if (!budgetAmount || Number(budgetAmount) <= 0) {
      setBudgetError('Please enter a budget greater than zero.');
      return;
    }

    if (
      !Number.isInteger(Number(budgetYear)) ||
      Number(budgetYear) < 1
    ) {
      setBudgetError('Please enter a valid year.');
      return;
    }

    setBudgetSubmitting(true);

    const budgetRequest = {
      amount: Number(budgetAmount),
      year: Number(budgetYear),
      month: Number(budgetMonth),
      userId: USER_ID,
    };

    try {
      const response = await fetch(`${API_BASE}/budgets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(budgetRequest),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.message || 'Could not save your budget.'
        );
      }

      setBudgetSuccess('Monthly budget saved successfully!');
      setBudgetSummary(undefined);
    } catch (err) {
      setBudgetError(
        `${err.message} Please check that the backend is running.`
      );
    } finally {
      setBudgetSubmitting(false);
    }
  };

  // Format amounts in Indian currency format.
  const formatAmount = (value) =>
    `₹${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // Format expense dates for display.
  const formatDate = (date) => {
    if (!date) return '';

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  // Current month's spending for Dashboard.
  const monthExpenses = expenses
    .filter((expense) =>
      expense.expenseDate?.startsWith(currentMonth) && expense.expenseDate <= localToday
    );
  const monthlyTotal = monthExpenses.reduce(
      (total, expense) => total + Number(expense.amount || 0),
      0
    );

  // Budget summary values.
  const currentBudget = activePage === 'Dashboard'
    ? (dashboardBudget?.month === currentMonth ? dashboardBudget.amount : undefined)
    : Number(budgetSummary?.budgetAmount ?? budgetSummary?.amount ?? 0);
  const budgetStatus = currentBudget === undefined ? 'Loading…'
    : currentBudget === null ? 'Unavailable' : 'Not set';

  const available = Math.round((currentBudget - monthlyTotal) * 100) / 100;
  const budgetReady = currentBudget > 0 && !loading && !error;
  const budgetTone = !budgetReady ? '' : available < 0 ? 'over'
    : available <= currentBudget * 0.3 ? 'low' : 'healthy';

  const currentSpent = Number(
    budgetSummary?.totalSpent ?? budgetSummary?.spent ?? 0
  );

  const remainingBudget = Number(
    budgetSummary?.remainingAmount ??
      budgetSummary?.remaining ??
      Math.max(currentBudget - currentSpent, 0)
  );

  const budgetPercentage = Number(
    budgetSummary?.percentageUsed ??
      budgetSummary?.percentage ??
      (currentBudget > 0 ? (currentSpent / currentBudget) * 100 : 0)
  );

  // Sort expenses by date, newest first.
  const sortedExpenses = [...expenses].sort((a, b) => {
    const dateComparison = (b.expenseDate || '').localeCompare(
      a.expenseDate || ''
    );

    if (dateComparison !== 0) return dateComparison;

    return Number(b.id || 0) - Number(a.id || 0);
  });

  // Reports calculations.
  const reportTotal = reportData.reduce(
    (total, item) => total + Number(item.totalAmount || 0),
    0
  );

  const highestCategoryTotal = Math.max(
    ...reportData.map((item) => Number(item.totalAmount || 0)),
    0
  );

  const sortedReportData = [...reportData].sort(
    (a, b) => Number(b.totalAmount || 0) - Number(a.totalAmount || 0)
  );

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <img src="/split.svg" width="38" height="38" alt="" />
          <span>SmartSplit</span>
        </div>

        <div className="menu-label">MENU</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              aria-current={activePage === item.name ? "page" : undefined}
              className={`nav-item ${
                activePage === item.name ? 'active' : ''
              }`}
              onClick={() => {
                if (activePage === 'Budgets' && item.name !== 'Budgets') {
                  setBudgetSummary(undefined);
                  setBudgetAmount('');
                }
                setActivePage(item.name);
                window.scrollTo(0, 0);
                setError('');
                setSuccess('');
                setBudgetError('');
                setBudgetSuccess('');
                setReportError('');
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={item.icon} /></svg>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">M</div>
            <div>
              <strong>My Account</strong>
              <small>Personal Tracker</small>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Top Bar */}
        <header className="topbar">
          <div>
            <h1>{activePage}</h1>
            <p>
              {{
                Dashboard: 'Your spending and budget at a glance.',
                Transactions: 'Add an expense or review your history.',
                Budgets: 'Set a monthly limit and track what remains.',
                Reports: 'Explore spending by month and category.',
                'Ask SmartSplit': 'Ask about spending and your monthly budget.',
              }[activePage]}
            </p>
          </div>

          <time className="period" dateTime={currentMonth}>{today.toLocaleDateString("en-IN", {month: "short", year: "numeric"})}</time>
        </header>

        {activePage === 'Ask SmartSplit' && <FinanceChat apiBase={API_BASE} />}
        {/* Dashboard */}
        {activePage === 'Dashboard' && (
          <>
            <section className="welcome">
              <svg className="contours" viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
                {Array.from({ length: 36 }, (_, i) => (
                  <path key={i} d={`M0 ${190 + i * 2} C240 ${215 - i * 7} 320 ${-170 + i * 13} 490 ${90 + i * 3} S710 ${-85 + i * 5} 840 ${10 + i * 4}`} />
                ))}
              </svg>
              <div>
                <p className="eyebrow">MONTH TO DATE</p>
                <h2>{loading || error ? "Spending overview" : formatAmount(monthlyTotal)}</h2>
                <p>
                  Spent in {today.toLocaleDateString("en-IN", {month: "long"})} across all categories
                </p>
              </div>

              <button
                className="add-button"
                onClick={() => {
                  setActivePage('Transactions');
                  setError('');
                  setSuccess('');
                }}
              >
                ＋ Add Expense
              </button>
            </section>

            {/* Summary Cards */}
            <section className="summary-grid">
              <div className="summary-card">
                <div className="card-heading">
                  <span>Average Daily Spending</span>
                  <span className="card-icon purple">₹</span>
                </div>
                <h2>{loading || error ? '—' : formatAmount(monthlyTotal / today.getDate())}</h2>
                <p className="muted">Per calendar day this month, including today</p>
              </div>

              <div className="summary-card">
                <div className="card-heading">
                  <span>Transactions this month</span>
                  <span className="card-icon orange">↗</span>
                </div>
                <h2>{loading || error ? '—' : monthExpenses.length}</h2>
                <p className="muted">{new Set(monthExpenses.map(item => item.categoryId)).size} categories this month</p>
              </div>

              <div className="summary-card available-budget" data-tone={budgetTone}>
                <div className="card-heading">
                  <span>Available Budget</span>
                  <span className="card-icon" aria-hidden="true">▤</span>
                </div>
                <h2>
                  {budgetReady ? formatAmount(Math.max(available, 0))
                    : currentBudget > 0 ? '—' : budgetStatus}
                </h2>
                <p className="muted">
                  {!budgetReady ? 'This month’s remaining budget'
                    : available < 0 ? `${formatAmount(-available)} over budget`
                    : `${(available / currentBudget * 100).toFixed(2)}% left of ${formatAmount(currentBudget)}`}
                </p>
              </div>
            </section>

            {/* Recent Transactions and Budget */}
            <section className="content-grid">
              <div className="panel transactions-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Transactions</h3>
                    <p>Your latest expenses</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setActivePage('Transactions')}
                  >
                    View all →
                  </button>
                </div>

                {loading ? (
                  <p className="list-message">
                    Loading your expenses...
                  </p>
                ) : sortedExpenses.length === 0 ? (
                  <p className="list-message">
                    No transactions yet. Add your first expense.
                  </p>
                ) : (
                  sortedExpenses.slice(0, 4).map((expense) => (
                    <div className="transaction" key={expense.id}>
                      <div className="transaction-icon" data-category={expense.categoryName}>₹</div>

                      <div className="transaction-details">
                        <strong>{expense.description}</strong>
                        <small>
                          {expense.categoryName || 'Uncategorized'}
                          {' · '}
                          {formatDate(expense.expenseDate)}
                        </small>
                      </div>

                      <strong className="amount">
                        − {formatAmount(expense.amount)}
                      </strong>
                    </div>
                  ))
                )}
              </div>

              <div className="panel budget-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Budget Overview</h3>
                    <p>Your monthly spending limit</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setActivePage('Budgets')}
                  >
                    Manage →
                  </button>
                </div>

                <div className="budget-total">
                  <strong>{formatAmount(monthlyTotal)}</strong>
                  <span>spent this month</span>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${
                        currentBudget > 0
                          ? Math.min(
                              (monthlyTotal / currentBudget) * 100,
                              100
                            )
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>

                <div className="budget-caption">
                  <span>
                    {currentBudget > 0
                      ? `${(
                          (monthlyTotal / currentBudget) *
                          100
                        ).toFixed(2)}% used`
                      : budgetStatus}
                  </span>
                  <span>
                    {currentBudget > 0
                      ? `${formatAmount(
                          Math.max(currentBudget - monthlyTotal, 0)
                        )} left`
                      : currentBudget === 0 ? 'Set a budget' : ''}
                  </span>
                </div>

                <div className="budget-note">
                  <span className="note-icon">✓</span>
                  <p>
                    {currentBudget === 0
                      ? 'Set a monthly budget to track your spending.'
                      : monthlyTotal > currentBudget
                      ? 'You have exceeded your monthly budget.'
                      : 'Spending compared with your monthly budget.'}
                  </p>
                </div>
              </div>
            </section>
          </>
        )}

        {/* Transactions Page */}
        {activePage === 'Transactions' && (
          <section className="panel feature-page">
            <ExpenseInbox
              apiBase={API_BASE}
              categories={categories}
              referenceDate={localToday}
              saveExpense={saveExpense}
              loadingCategories={loading}
            />

            <form className="expense-form" onSubmit={handleAddExpense}>
              <h3>Add New Expense</h3>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="description">Description</label>
                  <input
                    id="description"
                    type="text"
                    placeholder="e.g. Lunch"
                    value={description}
                    onChange={(event) =>
                      setDescription(event.target.value)
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="amount">Amount (₹)</label>
                  <input
                    id="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 250"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="category">Category</label>
                  <select
                    id="category"
                    value={categoryId}
                    onChange={(event) =>
                      setCategoryId(event.target.value)
                    }
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="expenseDate">Date</label>
                  <input
                    id="expenseDate"
                    type="date"
                    value={expenseDate}
                    onChange={(event) =>
                      setExpenseDate(event.target.value)
                    }
                    required
                  />
                </div>
              </div>

              {error && <p className="form-message error">{error}</p>}

              {success && (
                <p className="form-message success">{success}</p>
              )}

              <button
                className="add-button submit-button"
                type="submit"
                disabled={submitting || loading}
              >
                {submitting ? 'Saving...' : '＋ Save Expense'}
              </button>
            </form>

            <div className="expense-list-heading">
              <div>
                <h3>All Transactions</h3>
                <p>Expenses saved to your account</p>
              </div>

              <strong>
                {formatAmount(
                  expenses.reduce(
                    (total, expense) =>
                      total + Number(expense.amount || 0),
                    0
                  )
                )}
              </strong>
            </div>

            {loading ? (
              <p className="list-message">
                Loading your expenses...
              </p>
            ) : expenses.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">↕</div>
                <h3>No expenses found</h3>
                <p>
                  Add your first expense using the form above.
                </p>
              </div>
            ) : (
              <div className="expense-list">
                {sortedExpenses.map((expense) => (
                  <div className="transaction" key={expense.id}>
                    <div className="transaction-icon" data-category={expense.categoryName}>₹</div>

                    <div className="transaction-details">
                      <strong>{expense.description}</strong>
                      <small>
                        {expense.categoryName || 'Uncategorized'}
                        {' · '}
                        {formatDate(expense.expenseDate)}
                      </small>
                    </div>

                    <strong className="amount">
                      − {formatAmount(expense.amount)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Budgets Page */}
        {activePage === 'Budgets' && (
          <section className="panel feature-page">
            <form className="expense-form" onSubmit={handleSaveBudget}>
              <h3>Set Monthly Budget</h3>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="budgetMonth">Month</label>
                  <select
                    id="budgetMonth"
                    disabled={budgetSubmitting}
                    value={budgetMonth}
                    onChange={(event) => {
                      setBudgetMonth(event.target.value);
                      setBudgetSummary(undefined);
                      setBudgetAmount('');
                      setBudgetSuccess('');
                      setBudgetError('');
                    }}
                    required
                  >
                    {monthNames.map((name, index) => (
                      <option key={name} value={String(index + 1)}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="budgetYear">Year</label>
                  <input
                    id="budgetYear"
                    disabled={budgetSubmitting}
                    type="number"
                    min="1"
                    value={budgetYear}
                    onChange={(event) => {
                      setBudgetYear(event.target.value);
                      setBudgetSummary(undefined);
                      setBudgetAmount('');
                      setBudgetSuccess('');
                      setBudgetError('');
                    }}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="budgetAmount">Budget Amount (₹)</label>
                  <input
                    id="budgetAmount"
                    disabled={budgetLoading || budgetSubmitting}
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 20000"
                    value={budgetAmount}
                    onChange={(event) =>
                      setBudgetAmount(event.target.value)
                    }
                    required
                  />
                </div>
              </div>

              {budgetError && (
                <p className="form-message error">{budgetError}</p>
              )}

              {budgetSuccess && (
                <p className="form-message success">
                  {budgetSuccess}
                </p>
              )}

              <button
                className="add-button submit-button"
                type="submit"
                disabled={budgetSubmitting || budgetLoading}
              >
                {budgetSubmitting
                  ? 'Saving...'
                  : '＋ Save Monthly Budget'}
              </button>
            </form>

            <div className="expense-list-heading">
              <div>
                <h3>
                  {monthNames[Number(budgetMonth) - 1]} {budgetYear}{' '}
                  Summary
                </h3>
                <p>Your budget and spending for the selected month</p>
              </div>
            </div>

            {budgetLoading ? (
              <p className="list-message">Loading budget details...</p>
            ) : (
              <>
                <section className="summary-grid">
                  <div className="summary-card">
                    <div className="card-heading">
                      <span>Monthly Budget</span>
                      <span className="card-icon purple">₹</span>
                    </div>
                    <h2>
                      {currentBudget > 0
                        ? formatAmount(currentBudget)
                        : 'Not set'}
                    </h2>
                    <p className="muted">Your planned spending limit</p>
                  </div>

                  <div className="summary-card">
                    <div className="card-heading">
                      <span>Total Spent</span>
                      <span className="card-icon orange">↗</span>
                    </div>
                    <h2>{formatAmount(currentSpent)}</h2>
                    <p className="muted">
                      Expenses in the selected month
                    </p>
                  </div>

                  <div className="summary-card">
                    <div className="card-heading">
                      <span>Remaining</span>
                      <span className="card-icon green">▤</span>
                    </div>
                    <h2>
                      {currentBudget > 0
                        ? formatAmount(remainingBudget)
                        : '—'}
                    </h2>
                    <p className="muted">Budget left to spend</p>
                  </div>
                </section>

                <div className="panel budget-panel" style={{ marginTop: 20 }}>
                  <div className="panel-heading">
                    <div>
                      <h3>Budget Usage</h3>
                      <p>
                        {currentBudget > 0
                          ? 'Your spending compared with your budget'
                          : 'Save a budget to see your usage'}
                      </p>
                    </div>
                    <strong>
                      {currentBudget > 0
                        ? `${budgetPercentage.toFixed(2)}%`
                        : '—'}
                    </strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${
                          currentBudget > 0
                            ? Math.min(budgetPercentage, 100)
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>

                  <div className="budget-caption">
                    <span>{formatAmount(currentSpent)} spent</span>
                    <span>
                      {currentBudget > 0
                        ? `${formatAmount(currentBudget)} budget`
                        : 'No budget set'}
                    </span>
                  </div>

                  <div className="budget-note">
                    <span className="note-icon">✓</span>
                    <p>
                      {currentBudget === 0
                        ? 'Enter and save a budget amount to start tracking.'
                        : currentSpent > currentBudget
                        ? 'You have exceeded your budget for this month.'
                        : 'You are within your budget for this month.'}
                    </p>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* Reports Page */}
        {activePage === 'Reports' && (
          <section className="panel feature-page">
            {/* Month and Year Selector */}
            <div className="expense-form">
              <h3>Choose Report Period</h3>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="reportMonth">Month</label>
                  <select
                    id="reportMonth"
                    value={reportMonth}
                    onChange={(event) =>
                      setReportMonth(event.target.value)
                    }
                  >
                    {monthNames.map((name, index) => (
                      <option key={name} value={String(index + 1)}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="reportYear">Year</label>
                  <input
                    id="reportYear"
                    type="number"
                    min="1"
                    value={reportYear}
                    onChange={(event) =>
                      setReportYear(event.target.value)
                    }
                  />
                </div>
              </div>
            </div>

            {/* Report Summary */}
            {reportLoading ? (
              <p className="list-message">Loading your report...</p>
            ) : reportError ? (
              <p className="form-message error">{reportError}</p>
            ) : (
              <>
                <section className="summary-grid" style={{ marginTop: 20 }}>
                  <div className="summary-card">
                    <div className="card-heading">
                      <span>Total Spending</span>
                      <span className="card-icon purple">₹</span>
                    </div>
                    <h2>{formatAmount(reportTotal)}</h2>
                    <p className="muted">
                      Total expenses for this month
                    </p>
                  </div>

                  <div className="summary-card">
                    <div className="card-heading">
                      <span>Categories Used</span>
                      <span className="card-icon orange">▤</span>
                    </div>
                    <h2>{reportData.length}</h2>
                    <p className="muted">
                      Categories with expenses
                    </p>
                  </div>

                  <div className="summary-card">
                    <div className="card-heading">
                      <span>Average per Category</span>
                      <span className="card-icon green">₹</span>
                    </div>
                    <h2>
                      {formatAmount(
                        reportData.length > 0
                          ? reportTotal / reportData.length
                          : 0
                      )}
                    </h2>
                    <p className="muted">
                      Average spending across used categories
                    </p>
                  </div>
                </section>

                {/* Category Breakdown */}
                <div className="panel budget-panel" style={{ marginTop: 20 }}>
                  <div className="panel-heading">
                    <div>
                      <h3>Category-wise Spending</h3>
                      <p>
                        {monthNames[Number(reportMonth) - 1]} {reportYear}
                      </p>
                    </div>
                  </div>

                  {reportData.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">◷</div>
                      <h3>No expenses found</h3>
                      <p>
                        There are no recorded expenses for this month.
                      </p>
                    </div>
                  ) : (
                    <div style={{ marginTop: 20 }}>
                      {sortedReportData.map((item) => {
                        const categoryTotal = Number(
                          item.totalAmount || 0
                        );

                        const percentage =
                          reportTotal > 0
                            ? (categoryTotal / reportTotal) * 100
                            : 0;

                        const barWidth =
                          highestCategoryTotal > 0
                            ? (categoryTotal / highestCategoryTotal) * 100
                            : 0;

                        return (
                          <div
                            key={item.categoryId}
                            style={{ marginBottom: 24 }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 12,
                                marginBottom: 9,
                              }}
                            >
                              <strong>{item.categoryName}</strong>

                              <div style={{ textAlign: 'right' }}>
                                <strong>
                                  {formatAmount(categoryTotal)}
                                </strong>
                                <small
                                  style={{
                                    display: 'block',
                                    color: 'var(--muted)',
                                    marginTop: 3,
                                  }}
                                >
                                  {percentage.toFixed(1)}%
                                </small>
                              </div>
                            </div>

                            <div
                              style={{
                                width: '100%',
                                height: 10,
                                background: 'var(--line)',
                                borderRadius: 20,
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${barWidth}%`,
                                  height: '100%',
                                  background: 'var(--ramp)',
                                  borderRadius: 20,
                                  transition: 'width 0.3s ease',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
