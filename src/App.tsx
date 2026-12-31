import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness, CalendarDays,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, CreditCard,
  Download, Ellipsis, FileText, Filter, Heart, Home, LayoutDashboard, Menu, Moon,
  MoreHorizontal, Plus, Search, Settings, ShoppingBag, SlidersHorizontal, Sparkles,
  Sun, Target, Trash2, TrendingDown, TrendingUp, Utensils, Wallet, X, Zap,
} from 'lucide-react'
import {
  createDemoData, type Account, type AccountType, type Budget, type Category,
  type FinFlowData, type Goal, type Transaction, type TransactionType,
} from './data'

type Page = 'Overview' | 'Transactions' | 'Budgets' | 'Goals' | 'Accounts' | 'Settings'
type Dialog = { kind: 'transaction' | 'account' | 'budget' | 'goal' | 'contribute'; item?: Transaction | Account | Budget | Goal }
type Toast = { id: number; message: string; type: 'success' | 'error' }

const STORAGE_KEY = 'finflow-data-v1'
const localDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const currentMonth = localDate(new Date()).slice(0, 7)
const dateKey = (date: string) => date.slice(0, 7)
const today = () => localDate(new Date())
const makeId = () => crypto.randomUUID()
function readSavedData(): FinFlowData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...createDemoData(), ...JSON.parse(saved) } : createDemoData()
  } catch {
    return createDemoData()
  }
}

function amountValue(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')
}

function categoryIcon(name: string, size = 17) {
  const normalized = name.toLowerCase()
  const Icon = normalized.includes('food') || normalized.includes('dining') ? Utensils
    : normalized.includes('transport') ? ArrowRight
      : normalized.includes('shop') ? ShoppingBag
        : normalized.includes('bill') ? Zap
          : normalized.includes('health') ? Heart
            : normalized.includes('home') ? Home
              : normalized.includes('salary') || normalized.includes('freelance') ? BriefcaseBusiness
                : normalized.includes('entertainment') ? Sparkles
                  : CircleDollarSign
  return <Icon size={size} />
}

function monthTitle(month: string) {
  return new Date(`${month}-15T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

function App() {
  const [data, setData] = useState<FinFlowData>(readSavedData)
  const [page, setPage] = useState<Page>('Overview')
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All types')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [accountFilter, setAccountFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [toast, setToast] = useState<Toast | null>(null)
  const [dark, setDark] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)

  const update = (next: FinFlowData) => {
    setData(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      notify('Could not save changes in this browser.', 'error')
    }
  }
  const notify = (message: string, type: Toast['type'] = 'success') => {
    const id = Date.now()
    setToast({ id, message, type })
    window.setTimeout(() => setToast((active) => active?.id === id ? null : active), 3000)
  }

  const monthTransactions = data.transactions.filter((tx) => dateKey(tx.date) === selectedMonth)
  const monthIncome = monthTransactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + tx.amount, 0)
  const monthExpenses = monthTransactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0)
  const totalBalance = data.accounts.reduce((sum, account) => sum + account.openingBalance + data.transactions
    .filter((tx) => tx.accountId === account.id)
    .reduce((balance, tx) => balance + (tx.type === 'income' ? tx.amount : -tx.amount), 0), 0)
  const previousMonth = new Date(`${selectedMonth}-15T12:00:00`)
  previousMonth.setMonth(previousMonth.getMonth() - 1)
  const previousKey = localDate(previousMonth).slice(0, 7)
  const previousExpenses = data.transactions.filter((tx) => dateKey(tx.date) === previousKey && tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0)

  const visibleTransactions = useMemo(() => data.transactions
    .filter((tx) => dateFrom || dateTo
      ? (!dateFrom || tx.date >= dateFrom) && (!dateTo || tx.date <= dateTo)
      : dateKey(tx.date) === selectedMonth)
    .filter((tx) => filter === 'All types' || tx.type === filter.toLowerCase())
    .filter((tx) => !categoryFilter || tx.categoryId === categoryFilter)
    .filter((tx) => !accountFilter || tx.accountId === accountFilter)
    .filter((tx) => `${tx.title} ${tx.note} ${data.categories.find((cat) => cat.id === tx.categoryId)?.name ?? ''}`
      .toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date)), [accountFilter, categoryFilter, data, dateFrom, dateTo, filter, query, selectedMonth])

  const categorySpending = data.categories.filter((category) => category.type === 'expense').map((category) => ({
    ...category,
    spent: monthTransactions.filter((tx) => tx.categoryId === category.id && tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0),
  })).filter((category) => category.spent > 0).sort((a, b) => b.spent - a.spent)
  const recentTransactions = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)
  const budgetCards = data.budgets.map((budget) => {
    const category = data.categories.find((item) => item.id === budget.categoryId)
    const spent = monthTransactions.filter((tx) => tx.type === 'expense' && tx.categoryId === budget.categoryId).reduce((sum, tx) => sum + tx.amount, 0)
    return { ...budget, category, spent, percent: budget.amount ? Math.round(spent / budget.amount * 100) : 0 }
  }).filter((budget) => budget.category)

  const trend = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(`${currentMonth}-15T12:00:00`)
    date.setMonth(date.getMonth() - (5 - index))
    const key = localDate(date).slice(0, 7)
    const entries = data.transactions.filter((tx) => dateKey(tx.date) === key)
    return {
      month: date.toLocaleDateString(undefined, { month: 'short' }),
      Income: Math.round(entries.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + tx.amount, 0)),
      Expenses: Math.round(entries.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0)),
    }
  })

  const saveTransaction = (values: Record<string, string>, existing?: Transaction) => {
    const tx: Transaction = {
      id: existing?.id ?? makeId(),
      title: values.title.trim(),
      amount: Number(values.amount),
      type: values.type as TransactionType,
      categoryId: values.categoryId,
      accountId: values.accountId,
      date: values.date,
      note: values.note.trim(),
      recurring: values.recurring === 'on',
    }
    if (!tx.title || !Number.isFinite(tx.amount) || tx.amount <= 0 || !tx.categoryId || !tx.accountId || !tx.date) {
      notify('Enter a title, positive amount, category, account, and date.', 'error')
      return
    }
    update({ ...data, transactions: existing
      ? data.transactions.map((item) => item.id === tx.id ? tx : item)
      : [tx, ...data.transactions] })
    setDialog(null)
    notify(existing ? 'Transaction updated.' : 'Transaction added.')
  }

  const removeTransaction = (id: string) => {
    if (!window.confirm('Delete this transaction? Account balances will be recalculated.')) return
    update({ ...data, transactions: data.transactions.filter((tx) => tx.id !== id) })
    notify('Transaction deleted.')
  }

  const saveAccount = (values: Record<string, string>, existing?: Account) => {
    const name = values.name.trim()
    const openingBalance = Number(values.balance)
    if (!name || !Number.isFinite(openingBalance)) {
      notify('Enter a name and a valid starting balance.', 'error')
      return
    }
    const account: Account = {
      id: existing?.id ?? makeId(),
      name,
      type: values.type as AccountType,
      openingBalance,
      color: values.color || '#6375e8',
      archived: existing?.archived,
    }
    update({ ...data, accounts: existing
      ? data.accounts.map((item) => item.id === account.id ? account : item)
      : [...data.accounts, account] })
    setDialog(null)
    notify(existing ? 'Account updated.' : 'Account added.')
  }

  const saveBudget = (values: Record<string, string>, existing?: Budget) => {
    const amount = Number(values.amount)
    const categoryId = values.categoryId
    if (!categoryId || !Number.isFinite(amount) || amount <= 0) {
      notify('Choose a category and enter a positive monthly limit.', 'error')
      return
    }
    const budget = { id: existing?.id ?? makeId(), categoryId, amount }
    update({ ...data, budgets: existing
      ? [...data.budgets.filter((item) => item.id !== budget.id && item.categoryId !== categoryId), budget]
      : [...data.budgets.filter((item) => item.categoryId !== categoryId), budget] })
    setDialog(null)
    notify(existing ? 'Budget updated.' : 'Budget saved.')
  }

  const saveGoal = (values: Record<string, string>, existing?: Goal) => {
    const target = Number(values.target)
    const name = values.name.trim()
    if (!name || !Number.isFinite(target) || target <= 0 || !values.dueDate) {
      notify('Enter a goal name, positive target, and target date.', 'error')
      return
    }
    const goal: Goal = {
      id: existing?.id ?? makeId(),
      name,
      target,
      saved: existing?.saved ?? 0,
      dueDate: values.dueDate,
      color: existing?.color ?? '#7385ec',
    }
    update({ ...data, goals: existing
      ? data.goals.map((item) => item.id === goal.id ? goal : item)
      : [...data.goals, goal] })
    setDialog(null)
    notify(existing ? 'Goal updated.' : 'Your new goal is ready.')
  }

  const contribute = (values: Record<string, string>, goal: Goal) => {
    const amount = Number(values.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      notify('Enter a positive contribution amount.', 'error')
      return
    }
    update({ ...data, goals: data.goals.map((item) => item.id === goal.id
      ? { ...item, saved: Math.min(item.saved + amount, item.target) }
      : item) })
    setDialog(null)
    notify('Contribution added. Keep going!')
  }

  const exportCsv = () => {
    const rows = [['Date', 'Description', 'Type', 'Category', 'Account', 'Amount', 'Note'],
      ...visibleTransactions.map((tx) => [
        tx.date, tx.title, tx.type,
        data.categories.find((category) => category.id === tx.categoryId)?.name ?? '',
        data.accounts.find((account) => account.id === tx.accountId)?.name ?? '',
        tx.amount.toFixed(2), tx.note,
      ])]
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `finflow-transactions-${selectedMonth}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const resetDemo = () => {
    if (!window.confirm('Reset all browser data to the original FinFlow demo?')) return
    update(createDemoData())
    setPage('Overview')
    notify('Demo data restored.')
  }

  return (
    <div className={`app-shell${dark ? ' dark' : ''}`}>
      <aside className={`sidebar${mobileNav ? ' sidebar-open' : ''}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('Overview') }}>
          <span className="brand-mark"><span /><span /><span /></span>
          <span className="brand-name">finflow<span>.</span></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Main navigation">
          {([
            ['Overview', LayoutDashboard],
            ['Transactions', ArrowDownLeft],
            ['Budgets', SlidersHorizontal],
            ['Goals', Target],
            ['Accounts', Wallet],
          ] as const).map(([label, Icon]) => (
            <button key={label} className={`nav-link${page === label ? ' active' : ''}`} onClick={() => { setPage(label); setMobileNav(false) }}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {label === 'Budgets' && budgetCards.some((item) => item.percent >= 90) && <i className="nav-alert" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-tip">
          <div className="tip-icon"><Sparkles size={16} /></div>
          <strong>Little steps add up.</strong>
          <p>You’re building great money habits. Keep going!</p>
          <button onClick={() => setPage('Goals')}>See your goals <ArrowRight size={14} /></button>
        </div>
        <button className={`nav-link settings-link${page === 'Settings' ? ' active' : ''}`} onClick={() => setPage('Settings')}>
          <Settings size={18} strokeWidth={1.8} /><span>Settings</span>
        </button>
        <div className="profile-mini">
          <div className="avatar">{initials(data.profile.name)}</div>
          <div className="profile-mini-text"><strong>{data.profile.name}</strong><span>Personal workspace</span></div>
          <button className="icon-button tiny" title="Open settings" onClick={() => setPage('Settings')}><MoreHorizontal size={18} /></button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button>
          <div className="breadcrumb">My workspace <ChevronRight size={14} /><strong>{page}</strong></div>
          <div className="topbar-actions">
            <button className="period-select" onClick={() => {
              const date = new Date(`${selectedMonth}-15T12:00:00`)
              date.setMonth(date.getMonth() - 1)
              setSelectedMonth(localDate(date).slice(0, 7))
            }} title="Previous month"><ChevronLeft size={15} /></button>
            <button className="period-label" onClick={() => {
              const date = new Date(`${selectedMonth}-15T12:00:00`)
              date.setMonth(date.getMonth() + 1)
              const next = localDate(date).slice(0, 7)
              setSelectedMonth(next > currentMonth ? currentMonth : next)
            }}><CalendarDays size={15} />{monthTitle(selectedMonth)}<ChevronDown size={14} /></button>
            <button className="period-select" onClick={() => {
              const date = new Date(`${selectedMonth}-15T12:00:00`)
              date.setMonth(date.getMonth() + 1)
              const next = localDate(date).slice(0, 7)
              setSelectedMonth(next > currentMonth ? currentMonth : next)
            }} title="Next month"><ChevronRight size={15} /></button>
            <span className="topbar-divider" />
            <button className="icon-button theme-toggle" title={`Switch to ${dark ? 'light' : 'dark'} mode`} onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-button notification-button" title="Notifications"><Bell size={18} /><span /></button>
            <button className="avatar top-avatar" title="Open settings" onClick={() => setPage('Settings')}>{initials(data.profile.name)}</button>
          </div>
        </header>

        <div className="page-content">
          {page === 'Overview' && <Dashboard
            data={data} totalBalance={totalBalance} monthIncome={monthIncome} monthExpenses={monthExpenses}
            previousExpenses={previousExpenses} monthTransactions={monthTransactions} recent={recentTransactions}
            categories={categorySpending} budgets={budgetCards} trend={trend} currency={data.profile.currency}
            onAdd={() => setDialog({ kind: 'transaction' })} onTransactions={() => setPage('Transactions')}
            onEdit={(tx) => setDialog({ kind: 'transaction', item: tx })} onBudgets={() => setPage('Budgets')}
          />}
          {page === 'Transactions' && <TransactionsPage
            transactions={visibleTransactions} data={data} currency={data.profile.currency} query={query}
            filter={filter} categoryFilter={categoryFilter} accountFilter={accountFilter}
            dateFrom={dateFrom} dateTo={dateTo} setDateFrom={setDateFrom} setDateTo={setDateTo}
            setCategoryFilter={setCategoryFilter} setAccountFilter={setAccountFilter}
            setQuery={setQuery} setFilter={setFilter} onAdd={() => setDialog({ kind: 'transaction' })}
            onEdit={(tx) => setDialog({ kind: 'transaction', item: tx })} onDelete={removeTransaction}
            onExport={exportCsv} onClearFilters={() => {
              setQuery(''); setFilter('All types'); setCategoryFilter(''); setAccountFilter(''); setDateFrom(''); setDateTo('')
            }}
          />}
          {page === 'Budgets' && <BudgetsPage budgets={budgetCards} currency={data.profile.currency}
            onAdd={() => setDialog({ kind: 'budget' })} onEdit={(budget) => setDialog({ kind: 'budget', item: budget })}
            onDelete={(id) => { update({ ...data, budgets: data.budgets.filter((item) => item.id !== id) }); notify('Budget removed.') }}
          />}
          {page === 'Goals' && <GoalsPage goals={data.goals} currency={data.profile.currency}
            onAdd={() => setDialog({ kind: 'goal' })} onContribute={(goal) => setDialog({ kind: 'contribute', item: goal })}
            onDelete={(id) => { update({ ...data, goals: data.goals.filter((item) => item.id !== id) }); notify('Goal removed.') }}
            onEdit={(goal) => setDialog({ kind: 'goal', item: goal })}
          />}
          {page === 'Accounts' && <AccountsPage accounts={data.accounts} transactions={data.transactions} currency={data.profile.currency}
            onAdd={() => setDialog({ kind: 'account' })} onEdit={(account) => setDialog({ kind: 'account', item: account })}
            onArchive={(account) => {
              update({ ...data, accounts: data.accounts.map((item) => item.id === account.id ? { ...item, archived: !item.archived } : item) })
              notify(account.archived ? 'Account restored.' : 'Account archived.')
            }}
          />}
          {page === 'Settings' && <SettingsPage data={data} onSave={(profile) => { update({ ...data, profile }); notify('Your profile is up to date.') }}
            onReset={resetDemo} onCategoryAdd={(category) => { update({ ...data, categories: [...data.categories, category] }); notify('Category added.') }}
            onCategoryRemove={(id) => {
              if (data.transactions.some((tx) => tx.categoryId === id) || data.budgets.some((budget) => budget.categoryId === id)) {
                notify('This category is in use. Remove its transactions and budgets first.', 'error')
                return
              }
              update({ ...data, categories: data.categories.filter((category) => category.id !== id) })
              notify('Category removed.')
            }}
          />}
        </div>
      </main>

      {mobileNav && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      {dialog && <DataDialog dialog={dialog} data={data} onClose={() => setDialog(null)}
        onTransaction={saveTransaction} onAccount={saveAccount} onBudget={saveBudget} onGoal={saveGoal} onContribute={contribute} />}
      {toast && <div role="status" className={`toast ${toast.type}`}><span className="toast-check">{toast.type === 'success' ? <Check size={16} /> : <X size={16} />}</span>{toast.message}</div>}
    </div>
  )
}

type DashboardProps = {
  data: FinFlowData
  totalBalance: number
  monthIncome: number
  monthExpenses: number
  previousExpenses: number
  monthTransactions: Transaction[]
  recent: Transaction[]
  categories: (Category & { spent: number })[]
  budgets: (Budget & { category?: Category; spent: number; percent: number })[]
  trend: { month: string; Income: number; Expenses: number }[]
  currency: string
  onAdd: () => void
  onTransactions: () => void
  onEdit: (tx: Transaction) => void
  onBudgets: () => void
}

function Dashboard({ data, totalBalance, monthIncome, monthExpenses, previousExpenses, monthTransactions, recent, categories, budgets, trend, currency, onAdd, onTransactions, onEdit, onBudgets }: DashboardProps) {
  const spendChange = previousExpenses ? Math.round((monthExpenses - previousExpenses) / previousExpenses * 100) : 0
  return (
    <>
      <div className="page-heading">
        <div><div className="eyebrow">YOUR MONEY, IN FOCUS</div><h1>Good things are <span>growing.</span></h1><p>Here’s the shape of your finances this month.</p></div>
        <button className="button primary" onClick={onAdd}><Plus size={17} />Add transaction</button>
      </div>
      <section className="stat-grid">
        <StatCard label="Total balance" value={amountValue(totalBalance, currency)} detail="Across all your accounts" icon={<Wallet size={18} />} accent="lavender" />
        <StatCard label="Money in" value={amountValue(monthIncome, currency)} detail="Income this month" icon={<ArrowDownLeft size={18} />} accent="mint" />
        <StatCard label="Money out" value={amountValue(monthExpenses, currency)} detail="Spent this month" icon={<ArrowUpRight size={18} />} accent="peach" />
        <StatCard label="You’re keeping" value={amountValue(monthIncome - monthExpenses, currency)} detail="Income minus spending" icon={<Sparkles size={18} />} accent="blue" />
      </section>
      <section className="chart-grid">
        <div className="card trend-card">
          <div className="section-heading"><div><span className="card-kicker">THE BIG PICTURE</span><h2>Cash flow</h2></div><span className="chart-legend"><i className="legend-income" />Income <i className="legend-expense" />Expenses</span></div>
          <CashflowChart data={trend} currency={currency} />
          <div className="chart-footnote"><span className={`change-pill ${spendChange <= 0 ? 'positive' : 'negative'}`}>{spendChange <= 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />}{Math.abs(spendChange)}%</span><span>{spendChange <= 0 ? 'less' : 'more'} spent than last month</span></div>
        </div>
        <div className="card spending-card">
          <div className="section-heading"><div><span className="card-kicker">WHERE IT WENT</span><h2>Spending by category</h2></div><button className="icon-button" title="View transactions" onClick={onTransactions}><Ellipsis size={20} /></button></div>
          {categories.length ? <>
            <div className="donut-wrap">
              <DonutChart categories={categories} currency={currency} />
              <div className="donut-center"><span>total spent</span><strong>{amountValue(monthExpenses, currency)}</strong></div>
            </div>
            <div className="category-legend">{categories.slice(0, 5).map((category) => <div className="legend-row" key={category.id}><span className="legend-dot" style={{ background: category.color }} /><span className="legend-name">{category.name}</span><strong>{amountValue(category.spent, currency)}</strong></div>)}</div>
          </> : <EmptyState title="No spending yet" detail="Your spending breakdown will appear here." />}
        </div>
      </section>
      <section className="lower-grid">
        <div className="card transactions-card">
          <div className="section-heading"><div><span className="card-kicker">FRESH FROM YOUR ACCOUNTS</span><h2>Recent activity</h2></div><button className="text-link" onClick={onTransactions}>See all <ArrowRight size={14} /></button></div>
          <TransactionList transactions={recent} data={data} currency={currency} onEdit={onEdit} />
        </div>
        <div className="card budget-preview">
          <div className="section-heading"><div><span className="card-kicker">A LITTLE PLAN GOES A LONG WAY</span><h2>Monthly budgets</h2></div><button className="text-link" onClick={onBudgets}>See all <ArrowRight size={14} /></button></div>
          <div className="budget-preview-list">{budgets.slice(0, 4).map((budget) => {
            const color = budget.percent >= 100 ? '#e87979' : budget.percent >= 80 ? '#e7ad55' : '#58ad91'
            return <div className="budget-preview-item" key={budget.id}>
              <div className="budget-preview-top"><span className="budget-mini-icon" style={{ color: budget.category?.color, background: `${budget.category?.color}18` }}>{categoryIcon(budget.category?.name ?? '')}</span><span className="budget-preview-name">{budget.category?.name}</span><span className="budget-preview-amount">{amountValue(budget.spent, currency)} <i>/ {amountValue(budget.amount, currency)}</i></span></div>
              <div className="progress-track"><span style={{ width: `${Math.min(100, budget.percent)}%`, background: color }} /></div>
            </div>
          })}{budgets.length === 0 && <EmptyState title="No budgets set" detail="Create a monthly budget to get started." />}</div>
        </div>
      </section>
      <div className="sr-only">{monthTransactions.length} transactions this month</div>
    </>
  )
}

function CashflowChart({ data, currency }: { data: { month: string; Income: number; Expenses: number }[]; currency: string }) {
  const width = 600
  const height = 220
  const left = 42
  const right = 590
  const top = 9
  const bottom = 184
  const max = Math.max(1, ...data.flatMap((item) => [item.Income, item.Expenses])) * 1.08
  const x = (index: number) => left + (data.length > 1 ? index / (data.length - 1) : .5) * (right - left)
  const y = (value: number) => bottom - value / max * (bottom - top)
  const line = (key: 'Income' | 'Expenses') => data.map((item, index) => `${index ? 'L' : 'M'}${x(index)},${y(item[key])}`).join(' ')
  const area = (key: 'Income' | 'Expenses') => `${line(key)} L${x(data.length - 1)},${bottom} L${x(0)},${bottom} Z`
  const ticks = [0, .25, .5, .75, 1]
  const formatTick = (value: number) => value >= 1000 ? `${Math.round(value / 1000)}k` : String(Math.round(value))
  return <div className="chart-area">
    <svg className="cashflow-svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Income and expense trend for the last six months">
      <defs>
        <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#55b99b" stopOpacity=".2" /><stop offset="100%" stopColor="#55b99b" stopOpacity="0" /></linearGradient>
        <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef9c75" stopOpacity=".16" /><stop offset="100%" stopColor="#ef9c75" stopOpacity="0" /></linearGradient>
      </defs>
      {ticks.map((tick) => {
        const amount = max * tick
        const yPosition = y(amount)
        return <g key={tick}><line x1={left} x2={right} y1={yPosition} y2={yPosition} stroke="var(--line)" strokeDasharray="4 6" /><text x={left - 9} y={yPosition + 4} fill="var(--muted)" fontSize="10" textAnchor="end">{formatTick(amount)}</text></g>
      })}
      <path d={area('Income')} fill="url(#incomeFill)" /><path d={area('Expenses')} fill="url(#expenseFill)" />
      <path d={line('Income')} fill="none" stroke="#50ad91" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      <path d={line('Expenses')} fill="none" stroke="#e89270" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      {data.map((item, index) => <g key={item.month}>
        <text x={x(index)} y={height - 6} fill="var(--muted)" fontSize="10" textAnchor="middle">{item.month}</text>
        <circle cx={x(index)} cy={y(item.Income)} r="3" fill="#50ad91"><title>{item.month} income: {amountValue(item.Income, currency)}</title></circle>
        <circle cx={x(index)} cy={y(item.Expenses)} r="3" fill="#e89270"><title>{item.month} expenses: {amountValue(item.Expenses, currency)}</title></circle>
      </g>)}
    </svg>
  </div>
}

function DonutChart({ categories, currency }: { categories: (Category & { spent: number })[]; currency: string }) {
  const total = categories.reduce((sum, category) => sum + category.spent, 0)
  const circumference = 2 * Math.PI * 72
  let accumulated = 0
  return <svg className="donut-svg" viewBox="0 0 200 200" role="img" aria-label={`Spending by category, ${amountValue(total, currency)} total`}>
    {categories.map((category) => {
      const fraction = total ? category.spent / total : 0
      const dash = Math.max(0, fraction * circumference - 2)
      const offset = -accumulated * circumference
      accumulated += fraction
      return <circle key={category.id} cx="100" cy="100" r="72" fill="none" stroke={category.color}
        strokeWidth="17" strokeDasharray={`${dash} ${circumference}`} strokeDashoffset={offset}
        transform="rotate(-90 100 100)"><title>{category.name}: {amountValue(category.spent, currency)}</title></circle>
    })}
  </svg>
}

function StatCard({ label, value, detail, icon, accent }: { label: string; value: string; detail: string; icon: ReactNode; accent: string }) {
  return <div className="card stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${accent}`}>{icon}</span></div><strong className="stat-value">{value}</strong><div className="stat-detail">{detail}</div></div>
}

function TransactionList({ transactions, data, currency, onEdit, onDelete }: { transactions: Transaction[]; data: FinFlowData; currency: string; onEdit: (tx: Transaction) => void; onDelete?: (id: string) => void }) {
  if (!transactions.length) return <EmptyState title="It’s quiet here" detail="Add a transaction and it’ll show up right here." />
  return <div className="transaction-list">
    {transactions.map((tx) => {
      const category = data.categories.find((item) => item.id === tx.categoryId)
      const account = data.accounts.find((item) => item.id === tx.accountId)
      return <div key={tx.id} className="transaction-row">
        <div className="transaction-category-icon" style={{ background: `${category?.color ?? '#96a1b4'}18`, color: category?.color ?? '#96a1b4' }}>{categoryIcon(category?.name ?? '')}</div>
        <div className="transaction-main"><strong>{tx.title}</strong><span>{category?.name ?? 'Uncategorized'} <i /> {account?.name ?? 'Account removed'}</span></div>
        <div className="transaction-date">{new Date(`${tx.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
        <strong className={`transaction-amount ${tx.type}`}>{tx.type === 'income' ? '+' : '−'}{amountValue(tx.amount, currency)}</strong>
        <button className="row-edit" title="Edit transaction" onClick={() => onEdit(tx)}><MoreHorizontal size={17} /></button>
        {onDelete && <button className="row-delete" title="Delete transaction" onClick={() => onDelete(tx.id)}><Trash2 size={15} /></button>}
      </div>
    })}
  </div>
}

function TransactionsPage({ transactions, data, currency, query, filter, categoryFilter, accountFilter, dateFrom, dateTo, setQuery, setFilter, setCategoryFilter, setAccountFilter, setDateFrom, setDateTo, onAdd, onEdit, onDelete, onExport, onClearFilters }: {
  transactions: Transaction[]; data: FinFlowData; currency: string; query: string; filter: string
  categoryFilter: string; accountFilter: string; dateFrom: string; dateTo: string
  setQuery: (value: string) => void; setFilter: (value: string) => void
  setCategoryFilter: (value: string) => void; setAccountFilter: (value: string) => void
  setDateFrom: (value: string) => void; setDateTo: (value: string) => void
  onAdd: () => void; onEdit: (tx: Transaction) => void; onDelete: (id: string) => void; onExport: () => void; onClearFilters: () => void
}) {
  const hasFilters = Boolean(query || categoryFilter || accountFilter || dateFrom || dateTo || filter !== 'All types')
  return <>
    <div className="page-heading"><div><div className="eyebrow">THE DETAILS</div><h1>Your <span>transactions.</span></h1><p>Every little thing, all in one place.</p></div><button className="button primary" onClick={onAdd}><Plus size={17} />Add transaction</button></div>
    <section className="card table-card">
      <div className="table-toolbar"><div className="search-box"><Search size={17} /><input aria-label="Search transactions" placeholder="Search transactions..." value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button className="icon-button tiny" onClick={() => setQuery('')}><X size={14} /></button>}</div>
        <label className="filter-select"><Filter size={15} /><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All types</option><option>Income</option><option>Expense</option></select></label>
        <label className="filter-select"><select aria-label="Filter by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">All categories</option>{data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="filter-select"><select aria-label="Filter by account" value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}><option value="">All accounts</option>{data.accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
        <label className="date-filter"><CalendarDays size={14} /><input aria-label="From date" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /><span>to</span><input aria-label="To date" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
        <span className="result-count">{transactions.length} {transactions.length === 1 ? 'transaction' : 'transactions'}</span>
        {hasFilters && <button className="text-link clear-filters" onClick={onClearFilters}>Clear filters</button>}
        <button className="button secondary small-button" onClick={onExport}><Download size={15} />Export CSV</button>
      </div>
      {transactions.length ? <div className="table-wrap"><table><thead><tr><th>DESCRIPTION</th><th>CATEGORY</th><th>ACCOUNT</th><th>DATE</th><th>AMOUNT</th><th /></tr></thead><tbody>
        {transactions.map((tx) => {
          const category = data.categories.find((item) => item.id === tx.categoryId)
          const account = data.accounts.find((item) => item.id === tx.accountId)
          return <tr key={tx.id}><td><div className="table-description"><span className="transaction-category-icon small-category" style={{ background: `${category?.color ?? '#96a1b4'}18`, color: category?.color ?? '#96a1b4' }}>{categoryIcon(category?.name ?? '', 15)}</span><span><strong>{tx.title}</strong>{tx.note && <small>{tx.note}</small>}</span></div></td><td><span className="category-pill"><i style={{ background: category?.color }} />{category?.name ?? 'Uncategorized'}</span></td><td>{account?.name ?? 'Account removed'}</td><td>{new Date(`${tx.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td><td className={`table-amount ${tx.type}`}>{tx.type === 'income' ? '+' : '−'}{amountValue(tx.amount, currency)}</td><td><div className="table-actions"><button className="icon-button tiny" title="Edit" onClick={() => onEdit(tx)}><MoreHorizontal size={16} /></button><button className="icon-button tiny delete-action" title="Delete" onClick={() => onDelete(tx.id)}><Trash2 size={15} /></button></div></td></tr>
        })}
      </tbody></table></div> : <EmptyState title="No transactions found" detail="Try another search or add your first transaction." /> }
    </section>
  </>
}

function BudgetsPage({ budgets, currency, onAdd, onEdit, onDelete }: { budgets: (Budget & { category?: Category; spent: number; percent: number })[]; currency: string; onAdd: () => void; onEdit: (budget: Budget) => void; onDelete: (id: string) => void }) {
  const atRisk = budgets.filter((budget) => budget.percent >= 90).length
  return <>
    <div className="page-heading"><div><div className="eyebrow">SPENDING WITH INTENTION</div><h1>A plan for <span>your money.</span></h1><p>Small guardrails, more room to breathe.</p></div><button className="button primary" onClick={onAdd}><Plus size={17} />Create a budget</button></div>
    <div className="budget-summary card"><div className="budget-summary-icon"><SlidersHorizontal size={20} /></div><div><strong>{budgets.length} monthly budgets</strong><p>{atRisk ? `${atRisk} ${atRisk === 1 ? 'category is' : 'categories are'} getting close to the limit.` : 'You’re doing a lovely job keeping to your plan.'}</p></div><div className="budget-summary-total"><span>Planned this month</span><strong>{amountValue(budgets.reduce((sum, item) => sum + item.amount, 0), currency)}</strong></div></div>
    <div className="budget-grid">{budgets.map((budget) => {
      const color = budget.percent >= 100 ? '#e87979' : budget.percent >= 80 ? '#e7ad55' : '#58ad91'
      return <article className="card budget-card" key={budget.id}>
        <div className="budget-card-top"><span className="budget-category-icon" style={{ background: `${budget.category?.color}18`, color: budget.category?.color }}>{categoryIcon(budget.category?.name ?? '', 18)}</span><button className="icon-button tiny" title="Edit budget" onClick={() => onEdit(budget)}><MoreHorizontal size={18} /></button></div>
        <h3>{budget.category?.name}</h3><p className="budget-spend">{amountValue(budget.spent, currency)} <span>of {amountValue(budget.amount, currency)}</span></p>
        <div className="budget-progress"><div className="progress-track"><span style={{ width: `${Math.min(100, budget.percent)}%`, background: color }} /></div><div className="budget-progress-label"><span>{budget.percent >= 100 ? 'Limit reached' : `${amountValue(Math.max(0, budget.amount - budget.spent), currency)} left`}</span><strong style={{ color }}>{budget.percent}%</strong></div></div>
        <div className={`budget-status ${budget.percent >= 100 ? 'over' : budget.percent >= 90 ? 'near' : 'good'}`}>{budget.percent >= 100 ? <><TrendingUp size={14} /> Over your limit</> : budget.percent >= 90 ? <><TrendingUp size={14} /> Almost at your limit</> : <><Check size={14} /> Looking good</>}<button title="Remove budget" onClick={() => onDelete(budget.id)}><Trash2 size={14} /></button></div>
      </article>
    })}{budgets.length === 0 && <div className="card empty-budget"><EmptyState title="A little plan can go a long way" detail="Set a monthly spending limit for a category to begin." /><button className="button primary" onClick={onAdd}><Plus size={16} />Create a budget</button></div>}</div>
  </>
}

function GoalsPage({ goals, currency, onAdd, onContribute, onDelete, onEdit }: { goals: Goal[]; currency: string; onAdd: () => void; onContribute: (goal: Goal) => void; onDelete: (id: string) => void; onEdit: (goal: Goal) => void }) {
  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0)
  return <>
    <div className="page-heading"><div><div className="eyebrow">FUTURE YOU SAYS THANKS</div><h1>Good things take <span>time.</span></h1><p>Every contribution is a step in the right direction.</p></div><button className="button primary" onClick={onAdd}><Plus size={17} />New savings goal</button></div>
    <div className="goal-overview card"><div className="goal-overview-icon"><Target size={21} /></div><div className="goal-overview-copy"><strong>{amountValue(totalSaved, currency)} <span>saved so far</span></strong><p>Across {goals.length} {goals.length === 1 ? 'goal' : 'goals'}. Look at you go.</p></div><div className="goal-total"><span>All goals</span><strong>{amountValue(totalTarget, currency)}</strong></div><div className="goal-overall-track"><span style={{ width: `${totalTarget ? Math.min(100, totalSaved / totalTarget * 100) : 0}%` }} /></div></div>
    <div className="goal-grid">{goals.map((goal) => {
      const percent = Math.min(100, goal.target ? goal.saved / goal.target * 100 : 0)
      const due = new Date(`${goal.dueDate}T12:00:00`)
      return <article className="card goal-card" key={goal.id}>
        <div className="goal-card-top"><span className="goal-icon" style={{ color: goal.color, background: `${goal.color}18` }}><Target size={19} /></span><button className="icon-button tiny" title="Edit goal" onClick={() => onEdit(goal)}><MoreHorizontal size={18} /></button></div>
        <h3>{goal.name}</h3><p className="goal-due">Target date · {due.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</p>
        <div className="goal-progress-row"><div className="goal-ring" style={{ background: `conic-gradient(${goal.color} ${percent * 3.6}deg, var(--line) 0deg)` }}><div><strong>{Math.round(percent)}%</strong></div></div><div className="goal-numbers"><strong>{amountValue(goal.saved, currency)}</strong><span>of {amountValue(goal.target, currency)}</span><small>{amountValue(Math.max(0, goal.target - goal.saved), currency)} to go</small></div></div>
        <button className="button secondary contribute-button" onClick={() => onContribute(goal)} disabled={percent >= 100}><Plus size={16} />{percent >= 100 ? 'Goal reached!' : 'Add a contribution'}</button>
        <button className="goal-delete" title="Delete goal" onClick={() => onDelete(goal.id)}><Trash2 size={14} /> Remove goal</button>
      </article>
    })}{goals.length === 0 && <div className="card empty-budget"><EmptyState title="What are you dreaming about?" detail="Create a savings goal and give your next big thing a name." /><button className="button primary" onClick={onAdd}><Plus size={16} />Add your first goal</button></div>}</div>
  </>
}

function AccountsPage({ accounts, transactions, currency, onAdd, onEdit, onArchive }: { accounts: Account[]; transactions: Transaction[]; currency: string; onAdd: () => void; onEdit: (account: Account) => void; onArchive: (account: Account) => void }) {
  const balance = (account: Account) => account.openingBalance + transactions.filter((tx) => tx.accountId === account.id).reduce((sum, tx) => sum + (tx.type === 'income' ? tx.amount : -tx.amount), 0)
  return <>
    <div className="page-heading"><div><div className="eyebrow">ALL IN ONE PLACE</div><h1>Your <span>accounts.</span></h1><p>A clear view of where your money lives.</p></div><button className="button primary" onClick={onAdd}><Plus size={17} />Add an account</button></div>
    <div className="account-summary card"><div className="account-summary-icon"><Wallet size={20} /></div><div><span>Total across accounts</span><strong>{amountValue(accounts.filter((item) => !item.archived).reduce((sum, item) => sum + balance(item), 0), currency)}</strong></div><span className="account-summary-count">{accounts.filter((item) => !item.archived).length} active accounts</span></div>
    <div className="account-grid">{accounts.map((account) => <article className={`card account-card${account.archived ? ' archived' : ''}`} key={account.id}>
      <div className="account-card-heading"><span className="account-card-icon" style={{ background: `${account.color}1c`, color: account.color }}>{account.type === 'Credit card' ? <CreditCard size={19} /> : <Wallet size={19} />}</span><button className="icon-button tiny" title="Edit account" onClick={() => onEdit(account)}><MoreHorizontal size={18} /></button></div>
      <span className="account-type">{account.archived ? 'ARCHIVED' : account.type.toUpperCase()}</span><h3>{account.name}</h3><strong className="account-balance">{amountValue(balance(account), currency)}</strong>
      <div className="account-card-footer"><span><span className="account-color-dot" style={{ background: account.color }} />{transactions.filter((tx) => tx.accountId === account.id).length} transactions</span><button className="text-link" onClick={() => onArchive(account)}>{account.archived ? 'Restore' : 'Archive'} <ArrowRight size={13} /></button></div>
    </article>)}</div>
  </>
}

function SettingsPage({ data, onSave, onReset, onCategoryAdd, onCategoryRemove }: {
  data: FinFlowData; onSave: (profile: FinFlowData['profile']) => void; onReset: () => void
  onCategoryAdd: (category: Category) => void; onCategoryRemove: (id: string) => void
}) {
  const [name, setName] = useState(data.profile.name)
  const [email, setEmail] = useState(data.profile.email)
  const [currency, setCurrency] = useState(data.profile.currency)
  const [categoryName, setCategoryName] = useState('')
  const [categoryType, setCategoryType] = useState<TransactionType>('expense')
  const save = (event: FormEvent) => { event.preventDefault(); if (!name.trim() || !email.trim()) return; onSave({ name: name.trim(), email: email.trim(), currency }) }
  const addCategory = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = categoryName.trim()
    if (!trimmed || data.categories.some((item) => item.name.toLowerCase() === trimmed.toLowerCase() && item.type === categoryType)) return
    onCategoryAdd({ id: makeId(), name: trimmed, type: categoryType, color: categoryType === 'income' ? '#62b48c' : '#8b9be5', icon: 'shapes' })
    setCategoryName('')
  }
  return <>
    <div className="page-heading"><div><div className="eyebrow">MAKE IT YOURS</div><h1>Your space, <span>your way.</span></h1><p>A few little details to make FinFlow feel like home.</p></div></div>
    <section className="card settings-card">    <div className="settings-heading"><div className="settings-heading-icon"><Settings size={19} /></div><div><h2>Profile & preferences</h2><p>These details stay in this browser.</p></div></div>
    <form className="settings-form" onSubmit={save}><label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Display currency<select value={currency} onChange={(event) => setCurrency(event.target.value)}><option value="USD">USD - US Dollar</option><option value="INR">INR - Indian Rupee</option><option value="EUR">EUR - Euro</option><option value="GBP">GBP - British Pound</option><option value="CAD">CAD - Canadian Dollar</option><option value="AUD">AUD - Australian Dollar</option></select><small>Display only; amounts aren’t converted between currencies.</small></label><div className="settings-submit"><button className="button primary" type="submit"><Check size={16} />Save changes</button></div></form>
    </section>
    <section className="card settings-card category-settings"><div className="settings-heading"><div className="settings-heading-icon peach"><ShoppingBag size={19} /></div><div><h2>Your categories</h2><p>Add or remove categories to fit the way you spend.</p></div></div>
      <form className="category-add-form" onSubmit={addCategory}><input aria-label="New category name" placeholder="Name a new category" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /><select aria-label="Category type" value={categoryType} onChange={(event) => setCategoryType(event.target.value as TransactionType)}><option value="expense">Expense</option><option value="income">Income</option></select><button className="button secondary small-button" type="submit" disabled={!categoryName.trim()}><Plus size={15} />Add</button></form>
      <div className="settings-category-list">{data.categories.map((category) => <div className="settings-category" key={category.id}><span className="category-colored-icon" style={{ color: category.color, background: `${category.color}18` }}>{categoryIcon(category.name, 15)}</span><strong>{category.name}</strong><span className="category-type-label">{category.type}</span><button className="icon-button tiny" aria-label={`Remove ${category.name}`} title="Remove category" onClick={() => onCategoryRemove(category.id)}><Trash2 size={14} /></button></div>)}</div>
    </section>
    <section className="card settings-card data-settings"><div className="settings-heading"><div className="settings-heading-icon peach"><FileText size={19} /></div><div><h2>Browser data</h2><p>This demo saves your data locally on this device.</p></div></div><button className="button secondary" onClick={onReset}><Trash2 size={15} />Reset to demo data</button><p className="privacy-note">FinFlow is a local demo. It does not provide secure accounts, cloud sync, or a production backend. Don’t enter sensitive financial information.</p></section>
    <section className="card settings-card data-settings"><div className="settings-heading"><div className="settings-heading-icon"><Heart size={19} /></div><div><h2>About & credits</h2><p>FinFlow was made with care by FinFlow contributors.</p></div></div><a className="credit-link" href="https://github.com/Ranganagth/FinFlow" target="_blank" rel="noreferrer">FinFlow contributors · View the original project <ArrowRight size={14} /></a><p className="privacy-note">If you reuse or adapt FinFlow, credit FinFlow contributors and link back to the original project. See the LICENSE file for the attribution terms.</p></section>
  </>
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><div className="empty-state-icon"><Sparkles size={20} /></div><strong>{title}</strong><span>{detail}</span></div>
}

function DataDialog({ dialog, data, onClose, onTransaction, onAccount, onBudget, onGoal, onContribute }: {
  dialog: Dialog; data: FinFlowData; onClose: () => void
  onTransaction: (values: Record<string, string>, existing?: Transaction) => void
  onAccount: (values: Record<string, string>, existing?: Account) => void
  onBudget: (values: Record<string, string>, existing?: Budget) => void
  onGoal: (values: Record<string, string>, existing?: Goal) => void
  onContribute: (values: Record<string, string>, goal: Goal) => void
}) {
  const existing = dialog.item
  const isTransaction = dialog.kind === 'transaction'
  const isAccount = dialog.kind === 'account'
  const isBudget = dialog.kind === 'budget'
  const isGoal = dialog.kind === 'goal'
  const goal = dialog.kind === 'contribute' ? dialog.item as Goal : undefined
  const transaction = isTransaction ? existing as Transaction | undefined : undefined
  const account = isAccount ? existing as Account | undefined : undefined
  const budget = isBudget ? existing as Budget | undefined : undefined
  const editingGoal = isGoal ? existing as Goal | undefined : undefined
  const [txType, setTxType] = useState<TransactionType>(transaction?.type ?? 'expense')
  const relevantCategories = data.categories.filter((category) => category.type === txType)
  const accountChoices = data.accounts.filter((item) => !item.archived)
  const expenseCategories = data.categories.filter((category) => category.type === 'expense')
  const title = isTransaction ? transaction ? 'Edit transaction' : 'Add a transaction'
    : isAccount ? account ? 'Edit account' : 'Add an account'
      : isBudget ? budget ? 'Edit monthly budget' : 'Create a budget'
        : isGoal ? editingGoal ? 'Edit savings goal' : 'Start a new goal'
          : 'Add a little to your goal'
  const description = isTransaction ? 'Small details make the bigger picture.' : isAccount ? 'Keep all your money in one place.' : isBudget ? 'Give this category a monthly spending limit.' : isGoal ? 'Give your next big thing a name.' : `Every little bit helps with “${goal?.name}”.`
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>
    if (dialog.kind === 'transaction') onTransaction(values, transaction)
    else if (dialog.kind === 'account') onAccount(values, account)
    else if (dialog.kind === 'budget') onBudget(values, budget)
    else if (dialog.kind === 'goal') onGoal(values, editingGoal)
    else if (goal) onContribute(values, goal)
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <button className="modal-close icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button>
      <div className="modal-mark">{isTransaction ? <Wallet size={19} /> : isAccount ? <CreditCard size={19} /> : isBudget ? <SlidersHorizontal size={19} /> : <Target size={19} />}</div>
      <h2 id="dialog-title">{title}</h2><p className="modal-description">{description}</p>
      <form className="dialog-form" onSubmit={submit}>
        {isTransaction && <>
          <div className="type-switch"><button type="button" className={txType === 'expense' ? 'selected expense' : ''} onClick={() => setTxType('expense')}><ArrowUpRight size={15} />Expense</button><button type="button" className={txType === 'income' ? 'selected income' : ''} onClick={() => setTxType('income')}><ArrowDownLeft size={15} />Income</button></div>
          <input type="hidden" name="type" value={txType} />
          <label>Description<input name="title" required maxLength={80} placeholder={txType === 'income' ? 'e.g. Monthly paycheck' : 'e.g. Dinner with friends'} defaultValue={transaction?.title} autoFocus /></label>
          <label>Amount<div className="amount-input"><span>{new Intl.NumberFormat(undefined, { style: 'currency', currency: data.profile.currency }).formatToParts(0).find((part) => part.type === 'currency')?.value}</span><input name="amount" required type="number" min="0.01" step="0.01" placeholder="0.00" defaultValue={transaction?.amount} /></div></label>
          <div className="form-row"><label>Category<select name="categoryId" required defaultValue={transaction?.categoryId ?? relevantCategories[0]?.id}>{relevantCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Account<select name="accountId" required defaultValue={transaction?.accountId ?? accountChoices[0]?.id}>{accountChoices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
          <label>Date<input name="date" type="date" required defaultValue={transaction?.date ?? today()} /></label>
          <label>Note <span className="optional-label">OPTIONAL</span><input name="note" maxLength={160} placeholder="A little more detail" defaultValue={transaction?.note} /></label>
          <label className="checkbox-label"><input name="recurring" type="checkbox" defaultChecked={transaction?.recurring} />This is a recurring transaction</label>
        </>}
        {isAccount && <>
          <label>Account name<input name="name" required maxLength={50} placeholder="e.g. Everyday account" defaultValue={account?.name} autoFocus /></label>
          <div className="form-row"><label>Account type<select name="type" defaultValue={account?.type ?? 'Checking'}><option>Checking</option><option>Savings</option><option>Cash</option><option>Credit card</option></select></label><label>Starting balance<input name="balance" type="number" step="0.01" required defaultValue={account?.openingBalance ?? 0} /></label></div>
          <label>Color<span className="color-field"><input name="color" type="color" defaultValue={account?.color ?? '#6375e8'} /><span>Pick a color for this account</span></span></label>
        </>}
        {isBudget && <>
          <label>Category<select name="categoryId" required defaultValue={budget?.categoryId ?? expenseCategories[0]?.id}>{expenseCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label>Monthly limit<div className="amount-input"><span>{new Intl.NumberFormat(undefined, { style: 'currency', currency: data.profile.currency }).formatToParts(0).find((part) => part.type === 'currency')?.value}</span><input name="amount" type="number" required min="0.01" step="0.01" placeholder="500.00" defaultValue={budget?.amount} autoFocus /></div></label>
          <p className="form-hint">The limit applies to {monthTitle(currentMonth)}.</p>
        </>}
        {isGoal && <>
          <label>What are you saving for?<input name="name" required maxLength={60} placeholder="e.g. A well-deserved getaway" defaultValue={editingGoal?.name} autoFocus /></label>
          <label>Your target<div className="amount-input"><span>{new Intl.NumberFormat(undefined, { style: 'currency', currency: data.profile.currency }).formatToParts(0).find((part) => part.type === 'currency')?.value}</span><input name="target" type="number" required min="0.01" step="0.01" placeholder="2,000.00" defaultValue={editingGoal?.target} /></div></label>
          <label>Target date<input name="dueDate" type="date" required defaultValue={editingGoal?.dueDate ?? `${new Date().getFullYear()}-12-31`} /></label>
        </>}
        {dialog.kind === 'contribute' && goal && <>
          <label>Contribution<div className="amount-input"><span>{new Intl.NumberFormat(undefined, { style: 'currency', currency: data.profile.currency }).formatToParts(0).find((part) => part.type === 'currency')?.value}</span><input name="amount" type="number" required min="0.01" step="0.01" max={Math.max(0.01, goal.target - goal.saved)} placeholder="50.00" autoFocus /></div></label>
          <p className="form-hint">You’ve saved {amountValue(goal.saved, data.profile.currency)} of {amountValue(goal.target, data.profile.currency)} so far.</p>
        </>}
        <div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary"><Check size={16} />{dialog.kind === 'contribute' ? 'Add contribution' : isTransaction ? transaction ? 'Save changes' : 'Save transaction' : isAccount ? account ? 'Save changes' : 'Add account' : isBudget ? 'Save budget' : editingGoal ? 'Save changes' : 'Create goal'}</button></div>
      </form>
    </section>
  </div>
}

export default App
