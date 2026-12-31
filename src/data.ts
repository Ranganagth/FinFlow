export type TransactionType = 'income' | 'expense'
export type AccountType = 'Checking' | 'Savings' | 'Cash' | 'Credit card'

export interface Account {
  id: string
  name: string
  type: AccountType
  openingBalance: number
  color: string
  archived?: boolean
}

export interface Category {
  id: string
  name: string
  type: TransactionType
  color: string
  icon: string
}

export interface Transaction {
  id: string
  title: string
  amount: number
  type: TransactionType
  categoryId: string
  accountId: string
  date: string
  note: string
  recurring?: boolean
}

export interface Budget {
  id: string
  categoryId: string
  amount: number
}

export interface Goal {
  id: string
  name: string
  target: number
  saved: number
  dueDate: string
  color: string
}

export interface Profile {
  name: string
  email: string
  currency: string
}

export interface FinFlowData {
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
  goals: Goal[]
  profile: Profile
}

export const defaultCategories: Category[] = [
  { id: 'food', name: 'Food & dining', type: 'expense', color: '#f0a45a', icon: 'utensils' },
  { id: 'transport', name: 'Transport', type: 'expense', color: '#7c9cf5', icon: 'car' },
  { id: 'shopping', name: 'Shopping', type: 'expense', color: '#c48bea', icon: 'shopping-bag' },
  { id: 'bills', name: 'Bills & utilities', type: 'expense', color: '#54bdad', icon: 'bolt' },
  { id: 'health', name: 'Health', type: 'expense', color: '#ed7e8d', icon: 'heart' },
  { id: 'entertainment', name: 'Entertainment', type: 'expense', color: '#e6c45f', icon: 'sparkles' },
  { id: 'home', name: 'Home', type: 'expense', color: '#8eaaa2', icon: 'house' },
  { id: 'other-expense', name: 'Other', type: 'expense', color: '#96a1b4', icon: 'shapes' },
  { id: 'salary', name: 'Salary', type: 'income', color: '#35aa7d', icon: 'briefcase' },
  { id: 'freelance', name: 'Freelance', type: 'income', color: '#69b88f', icon: 'laptop' },
  { id: 'other-income', name: 'Other income', type: 'income', color: '#86c6a3', icon: 'circle-dollar-sign' },
]

const daysAgo = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return localDate(date)
}

const monthsAgo = (months: number, day = 15) => {
  const date = new Date()
  date.setDate(day)
  date.setMonth(date.getMonth() - months)
  return localDate(date)
}

const localDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function createDemoData(): FinFlowData {
  const accounts: Account[] = [
    { id: 'everyday', name: 'Everyday account', type: 'Checking', openingBalance: 4280.5, color: '#6375e8' },
    { id: 'savings', name: 'Rainy day fund', type: 'Savings', openingBalance: 7600, color: '#3fa88b' },
    { id: 'wallet', name: 'Cash wallet', type: 'Cash', openingBalance: 245, color: '#e0aa52' },
  ]
  const transactions: Transaction[] = [
    { id: 'tx1', title: 'Monthly paycheck', amount: 4650, type: 'income', categoryId: 'salary', accountId: 'everyday', date: daysAgo(1), note: 'Salary' },
    { id: 'tx2', title: 'Neighborhood market', amount: 86.4, type: 'expense', categoryId: 'food', accountId: 'everyday', date: daysAgo(1), note: 'Weekly groceries' },
    { id: 'tx3', title: 'Apartment rent', amount: 1280, type: 'expense', categoryId: 'home', accountId: 'everyday', date: daysAgo(2), note: 'Monthly rent', recurring: true },
    { id: 'tx4', title: 'Metro pass', amount: 64, type: 'expense', categoryId: 'transport', accountId: 'everyday', date: daysAgo(3), note: '' },
    { id: 'tx5', title: 'Dinner at Alma', amount: 58.25, type: 'expense', categoryId: 'food', accountId: 'wallet', date: daysAgo(4), note: 'Dinner with friends' },
    { id: 'tx6', title: 'Electricity bill', amount: 92.8, type: 'expense', categoryId: 'bills', accountId: 'everyday', date: daysAgo(5), note: '', recurring: true },
    { id: 'tx7', title: 'Design project', amount: 520, type: 'income', categoryId: 'freelance', accountId: 'everyday', date: daysAgo(7), note: 'Brand identity' },
    { id: 'tx8', title: 'Running shoes', amount: 112, type: 'expense', categoryId: 'shopping', accountId: 'everyday', date: daysAgo(9), note: '' },
    { id: 'tx9', title: 'Yoga studio', amount: 39, type: 'expense', categoryId: 'health', accountId: 'everyday', date: daysAgo(11), note: 'Monthly membership', recurring: true },
    { id: 'tx10', title: 'Cinema tickets', amount: 32, type: 'expense', categoryId: 'entertainment', accountId: 'wallet', date: daysAgo(14), note: '' },
    { id: 'tx11', title: 'Coffee & pastry', amount: 14.5, type: 'expense', categoryId: 'food', accountId: 'wallet', date: daysAgo(17), note: '' },
    { id: 'tx12', title: 'Water bill', amount: 38, type: 'expense', categoryId: 'bills', accountId: 'everyday', date: daysAgo(20), note: '', recurring: true },
    { id: 'tx13', title: 'Bookshop', amount: 27.9, type: 'expense', categoryId: 'shopping', accountId: 'everyday', date: daysAgo(25), note: '' },
    { id: 'tx14', title: 'Bonus interest', amount: 9.2, type: 'income', categoryId: 'other-income', accountId: 'savings', date: daysAgo(27), note: '' },
    { id: 'tx15', title: 'Weekend brunch', amount: 44, type: 'expense', categoryId: 'food', accountId: 'wallet', date: daysAgo(34), note: '' },
    { id: 'tx16', title: 'Monthly paycheck', amount: 4650, type: 'income', categoryId: 'salary', accountId: 'everyday', date: daysAgo(35), note: 'Salary' },
    { id: 'tx17', title: 'Monthly rent', amount: 1280, type: 'expense', categoryId: 'home', accountId: 'everyday', date: daysAgo(36), note: 'Monthly rent', recurring: true },
    { id: 'tx18', title: 'Market groceries', amount: 112, type: 'expense', categoryId: 'food', accountId: 'everyday', date: daysAgo(37), note: '' },
    { id: 'tx19', title: 'Transit pass', amount: 64, type: 'expense', categoryId: 'transport', accountId: 'everyday', date: daysAgo(38), note: '' },
    { id: 'tx20', title: 'Home internet', amount: 58, type: 'expense', categoryId: 'bills', accountId: 'everyday', date: daysAgo(41), note: '', recurring: true },
    { id: 'tx21', title: 'Dinner out', amount: 72, type: 'expense', categoryId: 'food', accountId: 'wallet', date: daysAgo(45), note: '' },
    { id: 'tx22', title: 'A good book', amount: 34, type: 'expense', categoryId: 'shopping', accountId: 'everyday', date: daysAgo(50), note: '' },
    ...Array.from({ length: 4 }, (_, index) => {
      const month = index + 2
      return [
        { id: `history-income-${month}`, title: 'Monthly paycheck', amount: 4650, type: 'income' as const, categoryId: 'salary', accountId: 'everyday', date: monthsAgo(month), note: 'Salary' },
        { id: `history-rent-${month}`, title: 'Monthly rent', amount: 1280, type: 'expense' as const, categoryId: 'home', accountId: 'everyday', date: monthsAgo(month, 2), note: 'Monthly rent', recurring: true },
        { id: `history-food-${month}`, title: 'Groceries', amount: 165 + month * 8, type: 'expense' as const, categoryId: 'food', accountId: 'everyday', date: monthsAgo(month, 8), note: '' },
        { id: `history-bills-${month}`, title: 'Monthly utilities', amount: 145, type: 'expense' as const, categoryId: 'bills', accountId: 'everyday', date: monthsAgo(month, 21), note: '', recurring: true },
      ]
    }).flat(),
  ]
  return {
    accounts,
    categories: defaultCategories,
    transactions,
    budgets: [
      { id: 'b1', categoryId: 'food', amount: 500 },
      { id: 'b2', categoryId: 'transport', amount: 220 },
      { id: 'b3', categoryId: 'shopping', amount: 280 },
      { id: 'b4', categoryId: 'bills', amount: 260 },
      { id: 'b5', categoryId: 'entertainment', amount: 160 },
    ],
    goals: [
      { id: 'g1', name: 'A little more adventure', target: 5000, saved: 2840, dueDate: '2026-12-31', color: '#7385ec' },
      { id: 'g2', name: 'New home office', target: 2200, saved: 1320, dueDate: '2026-10-01', color: '#43a78a' },
      { id: 'g3', name: 'Just in case', target: 10000, saved: 6250, dueDate: '2027-06-30', color: '#e0aa52' },
    ],
    profile: { name: 'Alex Morgan', email: 'alex@example.com', currency: 'USD' },
  }
}
